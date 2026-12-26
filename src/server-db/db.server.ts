import mysql from "mysql2/promise";
import { randomUUID } from "node:crypto";
import schemaSql from "../../server-db/schema.sql?raw";
import bcrypt from "bcryptjs";

let pool: mysql.Pool | undefined;
let ready: Promise<void> | undefined;

export type Conn = mysql.Pool | mysql.PoolConnection;

function makePool() {
  const url = process.env.DATABASE_URL;
  const common = {
    connectionLimit: 8,
    timezone: "Z",
    dateStrings: false,
    supportBigNumbers: true,
    charset: "utf8mb4",
    typeCast(field: any, next: () => unknown) {
      if (field.type === "TINY" && field.length === 1) {
        const v = field.string();
        return v === null ? null : v === "1";
      }
      if (field.type === "NEWDECIMAL" || field.type === "DECIMAL") {
        const v = field.string();
        return v === null ? null : Number(v);
      }
      if (field.type === "DATETIME" || field.type === "TIMESTAMP") {
        const v = field.string();
        return v === null ? null : new Date(v.replace(" ", "T") + "Z").toISOString();
      }
      return next();
    },
  } as const;
  if (url) return mysql.createPool({ uri: url, ...common });
  return mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ...common,
  });
}

export async function db(): Promise<mysql.Pool> {
  if (!pool) pool = makePool();
  if (!ready) ready = init(pool).catch((e) => { ready = undefined; throw e; });
  await ready;
  return pool;
}

export async function q<T = any>(conn: Conn, sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await conn.query(sql, params);
  return rows as T[];
}

export async function tx<T>(fn: (c: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const p = await db();
  const c = await p.getConnection();
  try {
    await c.beginTransaction();
    const out = await fn(c);
    await c.commit();
    return out;
  } catch (e) {
    await c.rollback().catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Table → column names, read from the live database (used to reject unknown columns). */
export const columns: Record<string, Set<string>> = {};

async function loadSchemaSql(): Promise<string> {
  return schemaSql;
}

async function init(p: mysql.Pool) {
  const sql = await loadSchemaSql();
  for (const stmt of sql.split(/;\s*\n/).map((s) => s.replace(/^\s*--.*$/gm, "").trim()).filter(Boolean)) {
    await p.query(stmt);
  }
  const cols = await q<{ t: string; c: string }>(p,
    "SELECT TABLE_NAME AS t, COLUMN_NAME AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()");
  for (const r of cols) (columns[r.t] ??= new Set()).add(r.c);
  await seed(p);
  await ensureAdmin(p);
}

async function seed(p: mysql.Pool) {
  const [{ n }] = await q<{ n: number }>(p, "SELECT COUNT(*) AS n FROM categories");
  if (Number(n) > 0) return;
  const cats: Record<string, string> = {};
  for (const [name, slug] of [["Necklaces", "necklaces"], ["Earrings", "earrings"], ["Bridal Sets", "bridal-sets"], ["Bangles", "bangles"]]) {
    cats[slug] = randomUUID();
    await p.query("INSERT INTO categories (id,name,slug) VALUES (?,?,?)", [cats[slug], name, slug]);
  }
  const products: [string, string, string, number, number, string, string, number, boolean, number, number][] = [
    ["Kundan Pearl Choker Set", "kundan-pearl-choker-set", "Handcrafted gold-plated kundan choker with pearl drops and matching earrings.", 2499, 3999, "/images/p1.jpg", "necklaces", 12, true, 4.8, 126],
    ["Antique Gold Jhumka Earrings", "antique-gold-jhumka-earrings", "Temple-inspired antique finish jhumkas with pearl fringe.", 899, 1499, "/images/p2.jpg", "earrings", 25, true, 4.7, 214],
    ["Polki Bridal Maang Tikka", "polki-bridal-maang-tikka", "Statement bridal maang tikka in polki finish with pearl drops.", 1199, 1899, "/images/p3.jpg", "bridal-sets", 10, true, 4.6, 88],
    ["Rose Gold Pearl Necklace", "rose-gold-pearl-necklace", "Delicate rose gold chain with freshwater-look pearls for everyday elegance.", 1599, 2299, "/images/p4.jpg", "necklaces", 18, true, 4.5, 64],
    ["Meenakari Kada Bangles", "meenakari-kada-bangles", "Pair of enamel meenakari kada bangles in vibrant traditional colours.", 1299, 1799, "/images/p5.jpg", "bangles", 20, false, 4.4, 41],
    ["Emerald Bridal Jewellery Set", "emerald-bridal-jewellery-set", "Complete bridal set with emerald stones: necklace, earrings and tikka.", 4999, 7499, "/images/p6.jpg", "bridal-sets", 6, true, 4.9, 57],
  ];
  for (const [name, slug, desc, price, compare, img, cat, stock, featured, rating, rc] of products) {
    await p.query(
      "INSERT INTO products (id,name,slug,description,price,compare_at_price,image_url,images,category_id,stock,is_featured,rating,rating_count) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [randomUUID(), name, slug, desc, price, compare, img, JSON.stringify([img]), cats[cat], stock, featured ? 1 : 0, rating, rc],
    );
  }
}

/** Creates or updates the owner's admin login from ADMIN_EMAIL / ADMIN_PASSWORD. */
async function ensureAdmin(p: mysql.Pool) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  if (password.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters — admin login not created");
    return;
  }
  const hash = await bcrypt.hash(password, 10);
  const existing = await q<{ id: string }>(p, "SELECT id FROM users WHERE email = ?", [email]);
  let id = existing[0]?.id;
  if (id) await p.query("UPDATE users SET password_hash = ? WHERE id = ?", [hash, id]);
  else {
    id = randomUUID();
    await p.query("INSERT INTO users (id,email,password_hash) VALUES (?,?,?)", [id, email, hash]);
    await p.query("INSERT IGNORE INTO profiles (id) VALUES (?)", [id]);
  }
  await p.query("INSERT IGNORE INTO user_roles (id,user_id,role) VALUES (?,?,'admin')", [randomUUID(), id]);
}
