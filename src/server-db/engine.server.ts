import { randomUUID } from "node:crypto";
import type { QueryDesc, DbResult } from "@/integrations/supabase/query-builder";
import { columns, db, q, type Conn } from "./db.server";

export type Ctx = { userId: string | null; isAdmin: boolean; privileged: boolean };

const IDENT = /^[a-z_][a-z0-9_]*$/;
const ident = (s: string) => {
  if (!IDENT.test(s)) throw new DbErr(`Invalid name: ${s}`);
  return "`" + s + "`";
};

export class DbErr extends Error {
  constructor(message: string, public code?: string) { super(message); }
}

/** Columns stored as JSON text but exposed as arrays. */
const JSON_COLS: Record<string, string[]> = { products: ["images"] };
/** TEXT columns that cannot carry a MySQL default. */
const TEXT_DEFAULTS: Record<string, Record<string, unknown>> = {
  products: { description: "", image_url: "", images: "[]" },
  orders: { admin_notes: "" },
  order_requests: { customer_update: "", admin_notes: "" },
  site_settings: { value: "" },
  private_settings: { value: "" },
  testimonials: { image_url: "" },
  hero_slides: { image_url: "", subtitle: "" },
  coupons: { description: "" },
};
const NO_ID = new Set(["site_settings", "private_settings", "order_access"]);
const PK: Record<string, string> = { site_settings: "key", private_settings: "key", order_access: "order_id" };

type Rule = { sql: string; params: unknown[] } | true | false;
type Policy = {
  read: (c: Ctx) => Rule;
  write: (c: Ctx) => boolean;
  insert?: (c: Ctx, row: Record<string, unknown>) => boolean;
};
const adminOnly = (c: Ctx) => c.isAdmin;
const open = () => true as const;
const POLICIES: Record<string, Policy> = {
  categories: { read: open, write: adminOnly },
  products: { read: (c) => (c.isAdmin ? true : { sql: "`is_active` = 1", params: [] }), write: adminOnly },
  orders: {
    read: (c) => (c.isAdmin ? true : c.userId ? { sql: "`user_id` = ?", params: [c.userId] } : false),
    write: adminOnly,
  },
  order_items: {
    read: (c) => c.isAdmin ? true : c.userId
      ? { sql: "`order_id` IN (SELECT id FROM orders WHERE user_id = ?)", params: [c.userId] } : false,
    write: () => false,
  },
  site_settings: { read: open, write: adminOnly },
  private_settings: { read: (c) => c.isAdmin, write: adminOnly },
  testimonials: {
    read: (c) => (c.isAdmin ? true : { sql: "`is_published` = 1", params: [] }),
    write: adminOnly,
    insert: (c, r) => c.isAdmin || (!r.is_published && Number(r.rating ?? 5) >= 1 && Number(r.rating ?? 5) <= 5),
  },
  hero_slides: { read: (c) => (c.isAdmin ? true : { sql: "`is_active` = 1", params: [] }), write: adminOnly },
  coupons: { read: (c) => c.isAdmin, write: adminOnly },
  order_requests: { read: (c) => c.isAdmin, write: adminOnly },
  order_access: { read: () => false, write: () => false },
  user_roles: { read: (c) => (c.userId ? { sql: "`user_id` = ?", params: [c.userId] } : false), write: () => false },
  profiles: { read: (c) => (c.userId ? { sql: "`id` = ?", params: [c.userId] } : false), write: () => false },
};

function cols(table: string) {
  const set = columns[table];
  if (!set) throw new DbErr(`Unknown table: ${table}`);
  return set;
}
function checkCol(table: string, c: string) {
  if (!cols(table).has(c)) throw new DbErr(`Unknown column ${table}.${c}`);
  return ident(c);
}

type Sel = { cols: string[] | "*"; embeds: { table: string; cols: string[] | "*" }[] };
function parseSelect(s = "*"): Sel {
  const out: Sel = { cols: [], embeds: [] };
  let depth = 0, cur = "";
  const parts: string[] = [];
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  const plain: string[] = [];
  let star = false;
  for (const raw of parts.map((p) => p.trim()).filter(Boolean)) {
    const m = raw.match(/^([a-z_]+)\((.*)\)$/s);
    if (m) {
      const inner = m[2].split(",").map((x) => x.trim()).filter(Boolean);
      out.embeds.push({ table: m[1], cols: inner.includes("*") || inner.length === 0 ? "*" : inner });
    } else if (raw === "*") star = true;
    else plain.push(raw);
  }
  out.cols = star || plain.length === 0 ? "*" : plain;
  return out;
}

function decodeRow(table: string, row: Record<string, unknown>) {
  for (const c of JSON_COLS[table] ?? []) {
    if (typeof row[c] === "string") {
      try { row[c] = JSON.parse(row[c] as string); } catch { row[c] = []; }
    }
  }
  return row;
}
function encodeVal(table: string, col: string, v: unknown) {
  if ((JSON_COLS[table] ?? []).includes(col)) return JSON.stringify(v ?? []);
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const d = new Date(v);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 23).replace("T", " ");
  }
  if (v !== null && typeof v === "object") return JSON.stringify(v);
  return v;
}

function whereSql(table: string, desc: QueryDesc, rule: Rule) {
  const parts: string[] = [];
  const params: unknown[] = [];
  if (rule === false) parts.push("0=1");
  else if (rule !== true) { parts.push(`(${rule.sql})`); params.push(...rule.params); }
  for (const f of desc.filters) {
    const c = checkCol(table, f.col);
    const v = encodeVal(table, f.col, f.val);
    switch (f.op) {
      case "eq": if (v === null) parts.push(`${c} IS NULL`); else { parts.push(`${c} = ?`); params.push(v); } break;
      case "neq": if (v === null) parts.push(`${c} IS NOT NULL`); else { parts.push(`(${c} <> ? OR ${c} IS NULL)`); params.push(v); } break;
      case "gt": parts.push(`${c} > ?`); params.push(v); break;
      case "gte": parts.push(`${c} >= ?`); params.push(v); break;
      case "lt": parts.push(`${c} < ?`); params.push(v); break;
      case "lte": parts.push(`${c} <= ?`); params.push(v); break;
      case "like": parts.push(`${c} LIKE ?`); params.push(v); break;
      case "is": parts.push(v === null ? `${c} IS NULL` : `${c} = ?`); if (v !== null) params.push(v); break;
      case "isnot": parts.push(v === null ? `${c} IS NOT NULL` : `${c} <> ?`); if (v !== null) params.push(v); break;
      case "in":
      case "notin": {
        const list = Array.isArray(f.val) ? f.val : [];
        if (list.length === 0) parts.push(f.op === "in" ? "0=1" : "1=1");
        else { parts.push(`${c} ${f.op === "in" ? "IN" : "NOT IN"} (${list.map(() => "?").join(",")})`); params.push(...list); }
        break;
      }
      default: throw new DbErr(`Unsupported filter ${f.op}`);
    }
  }
  return { sql: parts.length ? ` WHERE ${parts.join(" AND ")}` : "", params };
}

const EMBEDS: Record<string, Record<string, { fk: string }>> = {
  orders: { order_items: { fk: "order_id" }, order_requests: { fk: "order_id" } },
};

async function selectRows(conn: Conn, ctx: Ctx, desc: QueryDesc): Promise<DbResult> {
  const { table } = desc;
  const pol = POLICIES[table];
  if (!pol) throw new DbErr(`Unknown table: ${table}`);
  const rule = ctx.privileged ? true : pol.read(ctx);
  const sel = parseSelect(desc.columns);
  const colSql = sel.cols === "*" ? "*" : sel.cols.map((c) => checkCol(table, c)).join(",");
  const w = whereSql(table, desc, rule);
  let count: number | null = null;
  if (desc.count) {
    const [r] = await q<{ n: number }>(conn, `SELECT COUNT(*) AS n FROM ${ident(table)}${w.sql}`, w.params);
    count = Number(r.n);
    if (desc.head) return { data: null, error: null, count };
  }
  let sql = `SELECT ${colSql} FROM ${ident(table)}${w.sql}`;
  if (desc.order.length) sql += " ORDER BY " + desc.order.map((o) => `${checkCol(table, o.col)} ${o.ascending ? "ASC" : "DESC"}`).join(",");
  if (desc.limit != null) sql += ` LIMIT ${Math.max(0, Math.floor(desc.limit))}`;
  if (desc.offset != null) sql += ` OFFSET ${Math.max(0, Math.floor(desc.offset))}`;
  const rows = (await q<Record<string, unknown>>(conn, sql, w.params)).map((r) => decodeRow(table, r));
  for (const e of sel.embeds) {
    const rel = EMBEDS[table]?.[e.table];
    if (!rel) throw new DbErr(`Unknown relation ${e.table}`);
    const ids = rows.map((r) => r.id).filter(Boolean);
    const want = e.cols === "*" ? "*" : [...new Set([...e.cols, rel.fk])].map((c) => checkCol(e.table, c)).join(",");
    const childRule = ctx.privileged ? true : POLICIES[e.table].read(ctx);
    const child = ids.length && childRule !== false
      ? await q<Record<string, unknown>>(conn,
        `SELECT ${want} FROM ${ident(e.table)} WHERE ${ident(rel.fk)} IN (${ids.map(() => "?").join(",")})${childRule === true ? "" : ` AND (${childRule.sql})`}`,
        [...ids, ...(childRule === true ? [] : childRule.params)])
      : [];
    for (const r of rows) {
      r[e.table] = child.filter((c) => c[rel.fk] === r.id).map((c) => {
        const copy = { ...c };
        if (e.cols !== "*" && !e.cols.includes(rel.fk)) delete copy[rel.fk];
        return copy;
      });
    }
  }
  return finish(desc, rows, count);
}

function finish(desc: QueryDesc, rows: unknown[], count: number | null = null): DbResult {
  if (desc.single) {
    if (rows.length > 1) return { data: null, error: { message: "More than one row returned", code: "PGRST116" } };
    if (rows.length === 0) {
      return desc.single === "maybe"
        ? { data: null, error: null }
        : { data: null, error: { message: "No rows found", code: "PGRST116" } };
    }
    return { data: rows[0], error: null, count };
  }
  return { data: rows, error: null, count };
}

async function validate(conn: Conn, table: string, row: Record<string, unknown>, id?: unknown) {
  if (table === "categories" && row.parent_id) {
    if (row.parent_id === id) throw new DbErr("Choose a primary category as the parent");
    const [parent] = await q(conn, "SELECT id FROM categories WHERE id = ? AND parent_id IS NULL", [row.parent_id]);
    if (!parent) throw new DbErr("Choose a primary category as the parent");
    if (id) {
      const [kid] = await q(conn, "SELECT id FROM categories WHERE parent_id = ? LIMIT 1", [id]);
      if (kid) throw new DbErr("A primary category with subcategories cannot become a subcategory");
    }
  }
  if (table === "products" && Array.isArray(row.images) && row.images.length > 12) throw new DbErr("A product can have at most 12 photos");
  if (table === "coupons" && row.code != null && !/^[A-Z0-9_-]{3,30}$/.test(String(row.code))) throw new DbErr("Coupon code must be 3–30 capital letters, numbers, - or _");
}

function sqlError(e: any): DbResult {
  if (e instanceof DbErr) return { data: null, error: { message: e.message, code: e.code } };
  if (e?.code === "ER_DUP_ENTRY") return { data: null, error: { message: "This already exists", code: "23505" } };
  if (e?.code === "ER_ROW_IS_REFERENCED_2" || e?.code === "ER_ROW_IS_REFERENCED") return { data: null, error: { message: "This is still in use and cannot be deleted", code: "23503" } };
  console.error("db error", e);
  return { data: null, error: { message: "Something went wrong. Please try again." } };
}

export async function execute(ctx: Ctx, desc: QueryDesc, connIn?: Conn): Promise<DbResult> {
  try {
    const conn = connIn ?? (await db());
    const { table } = desc;
    const pol = POLICIES[table];
    if (!pol) throw new DbErr(`Unknown table: ${table}`);
    if (desc.action === "select") return await selectRows(conn, ctx, desc);
    const canWrite = ctx.privileged || pol.write(ctx);

    if (desc.action === "insert" || desc.action === "upsert") {
      const list = (Array.isArray(desc.values) ? desc.values : [desc.values ?? {}]) as Record<string, unknown>[];
      const ids: unknown[] = [];
      const pk = PK[table] ?? "id";
      for (const raw of list) {
        const row: Record<string, unknown> = { ...(TEXT_DEFAULTS[table] ?? {}), ...raw };
        if (!NO_ID.has(table) && !row.id) row.id = randomUUID();
        if (!canWrite && !(desc.action === "insert" && pol.insert?.(ctx, row))) throw new DbErr("You are not allowed to do this", "42501");
        if (!ctx.privileged && !ctx.isAdmin && table === "testimonials") row.is_published = false;
        await validate(conn, table, row, desc.action === "upsert" ? row.id : undefined);
        const keys = Object.keys(row);
        const colSql = keys.map((k) => checkCol(table, k)).join(",");
        const vals = keys.map((k) => encodeVal(table, k, row[k]));
        let sql = `INSERT INTO ${ident(table)} (${colSql}) VALUES (${keys.map(() => "?").join(",")})`;
        if (desc.action === "upsert") {
          const upd = keys.filter((k) => k !== pk && k in raw);
          sql += ` ON DUPLICATE KEY UPDATE ${(upd.length ? upd : [pk]).map((k) => `${ident(k)} = VALUES(${ident(k)})`).join(",")}`;
        }
        await conn.query(sql, vals);
        ids.push(row[pk]);
      }
      if (!desc.returning) return { data: null, error: null };
      const rows = await q<Record<string, unknown>>(conn, `SELECT * FROM ${ident(table)} WHERE ${ident(pk)} IN (${ids.map(() => "?").join(",")})`, ids);
      return finish(desc, rows.map((r) => decodeRow(table, r)));
    }

    if (!canWrite) throw new DbErr("You are not allowed to do this", "42501");
    const pk = PK[table] ?? "id";
    const w = whereSql(table, desc, true);
    if (!w.sql) throw new DbErr("Refusing to change every row");
    const matched = await q<Record<string, unknown>>(conn, `SELECT ${ident(pk)} AS k FROM ${ident(table)}${w.sql}`, w.params);
    const keys = matched.map((m) => m.k);
    if (keys.length === 0) return finish(desc, []);
    const inSql = `${ident(pk)} IN (${keys.map(() => "?").join(",")})`;
    if (desc.action === "update") {
      const vals = (desc.values ?? {}) as Record<string, unknown>;
      if (keys.length === 1) await validate(conn, table, vals, keys[0]);
      const set = Object.keys(vals);
      if (set.length) {
        await conn.query(`UPDATE ${ident(table)} SET ${set.map((k) => `${checkCol(table, k)} = ?`).join(",")} WHERE ${inSql}`,
          [...set.map((k) => encodeVal(table, k, vals[k])), ...keys]);
      }
      if (!desc.returning) return { data: null, error: null };
      const rows = await q<Record<string, unknown>>(conn, `SELECT * FROM ${ident(table)} WHERE ${inSql}`, keys);
      return finish(desc, rows.map((r) => decodeRow(table, r)));
    }
    const before = desc.returning ? await q<Record<string, unknown>>(conn, `SELECT * FROM ${ident(table)} WHERE ${inSql}`, keys) : [];
    await conn.query(`DELETE FROM ${ident(table)} WHERE ${inSql}`, keys);
    return desc.returning ? finish(desc, before.map((r) => decodeRow(table, r))) : { data: null, error: null };
  } catch (e) {
    return sqlError(e);
  }
}

export async function isAdminUser(userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const rows = await q(await db(), "SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'admin'", [userId]);
  return rows.length > 0;
}
