import { randomUUID } from "node:crypto";
import type { DbResult } from "@/integrations/supabase/query-builder";
import { db, q, tx, type Conn } from "./db.server";
import { DbErr, type Ctx } from "./engine.server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function setting(conn: Conn, key: string, table = "site_settings"): Promise<string | null> {
  const [r] = await q<{ value: string }>(conn, `SELECT value FROM ${table} WHERE \`key\` = ?`, [key]);
  return r ? r.value : null;
}
async function amount(conn: Conn, key: string, def: number) {
  const v = (await setting(conn, key))?.trim() ?? "";
  return /^[0-9]{1,7}(\.[0-9]{1,2})?$/.test(v) ? Number(v) : def;
}
async function shippingFeeFor(conn: Conn, subtotal: number) {
  if (subtotal <= 0 || subtotal >= (await amount(conn, "free_shipping_threshold", 1499))) return 0;
  return amount(conn, "shipping_fee", 99);
}
export async function paymentMethodEnabled(conn: Conn, m: string) {
  if (m === "cod") return ((await setting(conn, "cod_enabled")) ?? "true") === "true";
  if (m === "razorpay") {
    return ((await setting(conn, "razorpay_enabled")) ?? "false") === "true"
      && ((await setting(conn, "razorpay_key_id")) ?? "") !== ""
      && ((await setting(conn, "razorpay_key_secret", "private_settings")) ?? "") !== "";
  }
  return false;
}

type Coupon = { id: string; code: string; kind: string; value: number; min_order: number; max_discount: number | null; usage_limit: number | null; used_count: number; expires_at: string | null; is_active: boolean };
async function validCoupon(conn: Conn, code: string, subtotal: number, lock = false): Promise<Coupon> {
  const [c] = await q<Coupon>(conn, `SELECT * FROM coupons WHERE code = ?${lock ? " FOR UPDATE" : ""}`, [code.trim().toUpperCase()]);
  if (!c || !c.is_active) throw new DbErr("This coupon code is not valid");
  if (c.expires_at && new Date(c.expires_at) < new Date()) throw new DbErr("This coupon has expired");
  if (c.usage_limit != null && c.used_count >= c.usage_limit) throw new DbErr("This coupon has been fully used");
  if (subtotal < c.min_order) throw new DbErr(`Add items worth ₹${Math.round(c.min_order)} or more to use this coupon`);
  return c;
}
export function couponDiscount(kind: string, value: number, max: number | null, subtotal: number) {
  const raw = kind === "percent" ? Math.round((subtotal * value) / 100) : value;
  return Math.max(0, Math.min(subtotal, max ?? subtotal, raw));
}

type CartLine = { product_id: string; quantity: number };
function readCart(cart: unknown, min: number): CartLine[] {
  if (!Array.isArray(cart) || cart.length > 100 || cart.length < min) throw new DbErr(min ? "Your bag is empty or too large" : "Invalid bag");
  return cart.map((e: any) => ({ product_id: String(e?.product_id ?? ""), quantity: Number(e?.quantity) }));
}

async function quoteOrder(args: any) {
  const conn = await db();
  const cart = readCart(args.cart, 0).filter((l) => UUID.test(l.product_id));
  let sub = 0;
  if (cart.length) {
    const rows = await q<{ id: string; price: number }>(conn,
      `SELECT id, price FROM products WHERE is_active = 1 AND id IN (${cart.map(() => "?").join(",")})`, cart.map((l) => l.product_id));
    for (const l of cart) {
      const p = rows.find((r) => r.id === l.product_id);
      if (p) sub += p.price * Math.min(Math.max(Math.floor(l.quantity) || 1, 1), 99);
    }
  }
  let disc = 0, code = "", err = "";
  const coupon = String(args.coupon ?? "").trim();
  if (coupon) {
    try {
      const c = await validCoupon(conn, coupon, sub);
      disc = couponDiscount(c.kind, c.value, c.max_discount, sub);
      code = c.code;
    } catch (e) { if (e instanceof DbErr) err = e.message; else throw e; }
  }
  const ship = await shippingFeeFor(conn, sub - disc);
  return { subtotal: sub, discount: disc, shipping_fee: ship, total: sub - disc + ship, coupon_code: code, coupon_error: err,
    free_shipping_threshold: await amount(conn, "free_shipping_threshold", 1499) };
}

async function checkoutOrder(ctx: Ctx, args: any) {
  const d = args.details ?? {};
  const method = String(d.payment_method ?? "cod");
  const couponIn = String(d.coupon_code ?? "").trim().toUpperCase();
  return tx(async (c) => {
    if (!(await paymentMethodEnabled(c, method))) throw new DbErr("This payment method is not available");
    const cart = readCart(args.cart, 1);
    const s = (k: string) => String(d[k] ?? "").trim();
    const email = s("email").toLowerCase();
    if (s("customer_name").length < 1 || s("customer_name").length > 100 || s("address").length < 1 || s("address").length > 500
      || s("city").length < 1 || s("city").length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255
      || !/^[+0-9 ()-]{7,20}$/.test(String(d.phone ?? "")) || !/^[0-9]{6}$/.test(String(d.pincode ?? ""))) {
      throw new DbErr("Please enter valid delivery details");
    }
    const id = randomUUID();
    await c.query("INSERT INTO orders (id,user_id,customer_name,email,phone,address,city,pincode,payment_method,admin_notes) VALUES (?,?,?,?,?,?,?,?,?,'')",
      [id, ctx.userId, s("customer_name"), email, String(d.phone), s("address"), s("city"), String(d.pincode), method]);
    let total = 0;
    for (const line of [...cart].sort((a, b) => a.product_id.localeCompare(b.product_id))) {
      const qty = line.quantity;
      if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw new DbErr("Invalid quantity");
      if (!UUID.test(line.product_id)) throw new DbErr("A product is no longer available");
      const [p] = await q<{ id: string; name: string; price: number; stock: number }>(c,
        "SELECT id,name,price,stock FROM products WHERE id = ? AND is_active = 1 FOR UPDATE", [line.product_id]);
      if (!p) throw new DbErr("A product is no longer available");
      if (p.stock < qty) throw new DbErr(`Not enough stock for ${p.name}`);
      await c.query("UPDATE products SET stock = stock - ? WHERE id = ?", [qty, p.id]);
      await c.query("INSERT INTO order_items (id,order_id,product_id,product_name,price,quantity) VALUES (?,?,?,?,?,?)",
        [randomUUID(), id, p.id, p.name, p.price, qty]);
      total += p.price * qty;
    }
    let disc = 0, code = "";
    if (couponIn) {
      const cp = await validCoupon(c, couponIn, total, true);
      disc = couponDiscount(cp.kind, cp.value, cp.max_discount, total);
      code = cp.code;
      await c.query("UPDATE coupons SET used_count = used_count + 1 WHERE id = ?", [cp.id]);
    }
    const ship = await shippingFeeFor(c, total - disc);
    const finalTotal = total - disc + ship;
    await c.query("UPDATE orders SET subtotal=?, discount=?, shipping_fee=?, coupon_code=?, total=? WHERE id=?", [total, disc, ship, code, finalTotal, id]);
    const tracking = randomUUID();
    await c.query("INSERT INTO order_access (order_id,tracking_code) VALUES (?,?)", [id, tracking]);
    return { id, tracking_code: tracking, total: finalTotal, payment_method: method };
  });
}

async function canSeeOrder(conn: Conn, ctx: Ctx, orderId: string, code: unknown) {
  if (!UUID.test(orderId)) return false;
  const [o] = await q<{ user_id: string | null; tracking_code: string | null }>(conn,
    "SELECT o.user_id, a.tracking_code FROM orders o LEFT JOIN order_access a ON a.order_id = o.id WHERE o.id = ?", [orderId]);
  if (!o) return false;
  return (ctx.userId != null && o.user_id === ctx.userId) || (typeof code === "string" && code !== "" && o.tracking_code === code);
}

async function trackOrder(ctx: Ctx, args: any) {
  const conn = await db();
  const id = String(args.order_ref ?? "");
  if (!(await canSeeOrder(conn, ctx, id, args.access_code))) throw new DbErr("Order not found. Check your order ID and tracking code.");
  const [o] = await q<any>(conn, "SELECT id,total,subtotal,shipping_fee,discount,coupon_code,status,created_at,courier,tracking_number,shipped_at,delivered_at FROM orders WHERE id = ?", [id]);
  o.items = await q(conn, "SELECT product_name,quantity,price FROM order_items WHERE order_id = ?", [id]);
  o.requests = await q(conn, "SELECT id,kind,reason,status,customer_update,created_at FROM order_requests WHERE order_id = ? ORDER BY created_at DESC", [id]);
  return o;
}

async function submitOrderRequest(ctx: Ctx, args: any) {
  const kind = String(args.request_kind ?? "");
  const reason = String(args.request_reason ?? "").trim();
  if (!["return", "exchange"].includes(kind) || reason.length < 1 || reason.length > 2000) throw new DbErr("Choose return or exchange and enter a reason");
  const id = String(args.order_ref ?? "");
  return tx(async (c) => {
    if (!(await canSeeOrder(c, ctx, id, args.access_code))) throw new DbErr("Order not found. Check your tracking details.");
    const [o] = await q<{ status: string; user_id: string | null }>(c, "SELECT status,user_id FROM orders WHERE id = ? FOR UPDATE", [id]);
    if (o.status !== "delivered") throw new DbErr("Return/exchange requests are available after delivery");
    const open = await q(c, "SELECT 1 FROM order_requests WHERE order_id = ? AND status NOT IN ('rejected','refunded','exchanged','closed')", [id]);
    if (open.length) throw new DbErr("An open request already exists for this order");
    const rid = randomUUID();
    await c.query("INSERT INTO order_requests (id,order_id,user_id,kind,reason,customer_update,admin_notes) VALUES (?,?,?,?,?,'','')", [rid, id, o.user_id, kind, reason]);
    return rid;
  });
}

export async function runRpc(ctx: Ctx, name: string, args: any): Promise<DbResult> {
  try {
    switch (name) {
      case "has_role":
        return { data: args?._role === "admin" ? (args?._user_id === ctx.userId && ctx.isAdmin) || ctx.privileged : Boolean(ctx.userId), error: null };
      case "payment_method_enabled":
        return { data: await paymentMethodEnabled(await db(), String(args?.m ?? "")), error: null };
      case "quote_order": return { data: await quoteOrder(args ?? {}), error: null };
      case "checkout_order": return { data: await checkoutOrder(ctx, args ?? {}), error: null };
      case "track_order": return { data: await trackOrder(ctx, args ?? {}), error: null };
      case "submit_order_request": return { data: await submitOrderRequest(ctx, args ?? {}), error: null };
      default: return { data: null, error: { message: `Unknown action ${name}` } };
    }
  } catch (e) {
    if (e instanceof DbErr) return { data: null, error: { message: e.message } };
    console.error("rpc error", name, e);
    return { data: null, error: { message: "Something went wrong. Please try again." } };
  }
}
