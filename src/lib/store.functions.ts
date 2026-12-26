import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const orderRef = z.object({ orderId: z.string().uuid(), trackingCode: z.string().uuid() });

async function verifiedOrder(orderId: string, trackingCode: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: acc } = await supabaseAdmin.from("order_access").select("tracking_code").eq("order_id", orderId).maybeSingle();
  if (!acc || acc.tracking_code !== trackingCode) throw new Error("Order not found");
  const { data: order } = await supabaseAdmin.from("orders").select("*").eq("id", orderId).single();
  if (!order) throw new Error("Order not found");
  return { admin: supabaseAdmin, order };
}

/** Sends the confirmation email for a cash-on-delivery order. */
export const notifyOrderPlaced = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderRef.parse(d))
  .handler(async ({ data }) => {
    const { admin, order } = await verifiedOrder(data.orderId, data.trackingCode);
    if (order.payment_method !== "cod") return { ok: false };
    const { sendOrderEmail } = await import("./store.server");
    await sendOrderEmail(admin, order.id);
    return { ok: true };
  });

export const createRazorpayOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderRef.parse(d))
  .handler(async ({ data }) => {
    const { admin, order } = await verifiedOrder(data.orderId, data.trackingCode);
    if (order.payment_method !== "razorpay" || order.payment_status === "paid") throw new Error("This order cannot be paid online");
    const { readSettings } = await import("./store.server");
    const s = await readSettings(admin);
    const keyId = s["razorpay_key_id"], secret = s["razorpay_key_secret"];
    if (!keyId || !secret) throw new Error("Online payment is not set up");
    const amount = Math.round(Number(order.total) * 100);
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${keyId}:${secret}`) },
      body: JSON.stringify({ amount, currency: "INR", receipt: order.id.slice(0, 40) }),
    });
    const body = (await res.json()) as { id?: string; error?: { description?: string } };
    if (!res.ok || !body.id) {
      console.error("razorpay order failed", body);
      throw new Error(body.error?.description ?? "Could not start online payment");
    }
    await admin.from("orders").update({ razorpay_order_id: body.id }).eq("id", order.id);
    return { keyId, razorpayOrderId: body.id, amount, name: order.customer_name, email: order.email, phone: order.phone };
  });

export const verifyRazorpayPayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    orderRef.extend({ paymentId: z.string().min(1).max(100), signature: z.string().min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { admin, order } = await verifiedOrder(data.orderId, data.trackingCode);
    if (!order.razorpay_order_id) throw new Error("Payment not started");
    const { readSettings, hmacHex, sendOrderEmail } = await import("./store.server");
    const s = await readSettings(admin);
    const expected = await hmacHex(s["razorpay_key_secret"] ?? "", `${order.razorpay_order_id}|${data.paymentId}`);
    if (expected !== data.signature) throw new Error("Payment could not be verified");
    await admin.from("orders").update({ payment_status: "paid", razorpay_payment_id: data.paymentId }).eq("id", order.id);
    await sendOrderEmail(admin, order.id);
    return { ok: true };
  });

/** Admin-only: send a test email with the saved SMTP settings. */
export const sendTestEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ to: z.string().email().max(255) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { readSettings, smtpFrom, sendMail } = await import("./store.server");
    const cfg = smtpFrom(await readSettings(supabaseAdmin));
    if (!cfg) return { ok: false, error: "Fill in SMTP host, username and password first" };
    try {
      await sendMail(cfg, data.to, "Test email from your store", "<p>Your email settings are working.</p>");
      return { ok: true, error: "" };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Sending failed" };
    }
  });
