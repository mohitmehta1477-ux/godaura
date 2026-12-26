// Server-only helpers: SMTP mail + privileged settings reads.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Admin = SupabaseClient<Database>;

export async function readSettings(admin: Admin) {
  const [pub, priv] = await Promise.all([
    admin.from("site_settings").select("key,value"),
    admin.from("private_settings").select("key,value"),
  ]);
  const map: Record<string, string> = {};
  for (const r of pub.data ?? []) map[r.key] = r.value;
  for (const r of priv.data ?? []) map[r.key] = r.value;
  return map;
}

export type SmtpConfig = { host: string; port: number; user: string; pass: string; from: string; secure: boolean };

export function smtpFrom(s: Record<string, string>): SmtpConfig | null {
  if (!s["smtp_pass"] && process.env.SMTP_PASS) {
    s = {
      smtp_host: process.env.SMTP_HOST || "",
      smtp_port: process.env.SMTP_PORT || "465",
      smtp_user: process.env.SMTP_USER || "",
      smtp_pass: process.env.SMTP_PASS,
      smtp_from: process.env.SMTP_FROM || process.env.SMTP_USER || "",
    };
  }
  if (!s["smtp_host"] || !s["smtp_user"] || !s["smtp_pass"]) return null;
  const port = Number(s["smtp_port"] || 465);
  return { host: s["smtp_host"], port, user: s["smtp_user"], pass: s["smtp_pass"], from: s["smtp_from"] || s["smtp_user"], secure: port === 465 };
}

export async function sendMail(cfg: SmtpConfig, to: string, subject: string, html: string, bcc?: string) {
  const nodemailer = (await import("nodemailer")).default;
  const t = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  });
  await t.sendMail({ from: cfg.from, to, bcc: bcc || undefined, subject, html });
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendOrderEmail(admin: Admin, orderId: string) {
  const { data: o } = await admin.from("orders").select("*, order_items(product_name,quantity,price)").eq("id", orderId).single();
  if (!o || o.email_sent) return;
  const s = await readSettings(admin);
  const cfg = smtpFrom(s);
  if (!cfg) return;
  const { data: acc } = await admin.from("order_access").select("tracking_code").eq("order_id", orderId).single();
  const rows = (o.order_items ?? []).map((i) => `<tr><td>${esc(i.product_name)} × ${i.quantity}</td><td align="right">₹${Number(i.price) * i.quantity}</td></tr>`).join("");
  const pay = o.payment_method === "razorpay" ? `Paid online (${o.payment_status})` : "Cash on delivery";
  const html = `<div style="font-family:Georgia,serif;max-width:560px;margin:auto;padding:24px;background:#ffffff;color:#222">
<h2>Thank you for your order, ${esc(o.customer_name)}!</h2>
<p>Order ID: <b>${o.id}</b><br/>Tracking code: <b>${acc?.tracking_code ?? ""}</b></p>
<table width="100%" cellpadding="6">${rows}${Number(o.discount) > 0 ? `<tr><td>Coupon ${esc(o.coupon_code)}</td><td align="right">− ₹${o.discount}</td></tr>` : ""}${Number(o.subtotal) > 0 ? `<tr><td>Shipping</td><td align="right">${Number(o.shipping_fee) > 0 ? `₹${o.shipping_fee}` : "Free"}</td></tr>` : ""}<tr><td><b>Total</b></td><td align="right"><b>₹${o.total}</b></td></tr></table>
<p>Payment: ${pay}</p><p>Delivery to: ${esc(o.address)}, ${esc(o.city)} - ${esc(o.pincode)}</p></div>`;
  try {
    await sendMail(cfg, o.email, `Order confirmed — ${o.id.slice(0, 8).toUpperCase()}`, html, s["smtp_admin_email"]);
    await admin.from("orders").update({ email_sent: true }).eq("id", orderId);
  } catch (e) {
    console.error("order email failed", e);
  }
}

export async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
