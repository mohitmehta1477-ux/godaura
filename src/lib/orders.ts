import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const deliverySchema = z.object({
  customer_name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().regex(/^[+0-9 ()-]{7,20}$/),
  address: z.string().trim().min(1).max(500),
  city: z.string().trim().min(1).max(100),
  pincode: z.string().regex(/^\d{6}$/, "Enter a six-digit PIN code"),
});
export const trackingSchema = z.object({ orderId: z.string().uuid(), code: z.string().uuid().optional() });
export const requestSchema = z.object({ kind: z.enum(["return", "exchange"]), reason: z.string().trim().min(1).max(2000) });
export const trackedOrderSchema = z.object({
  id: z.string(), total: z.number(), status: z.string(), created_at: z.string(),
  subtotal: z.number().default(0), shipping_fee: z.number().default(0), discount: z.number().default(0), coupon_code: z.string().default(""),
  courier: z.string(), tracking_number: z.string(), shipped_at: z.string().nullable(), delivered_at: z.string().nullable(),
  items: z.array(z.object({ product_name: z.string(), quantity: z.number(), price: z.number() })),
  requests: z.array(z.object({ id: z.string(), kind: z.string(), reason: z.string(), status: z.string(), customer_update: z.string(), created_at: z.string() })),
});
export type TrackedOrder = z.infer<typeof trackedOrderSchema>;
export async function fetchTrackedOrder(orderId: string, code?: string) {
  const input = trackingSchema.parse({ orderId, code: code || undefined });
  const { data, error } = await supabase.rpc("track_order", { order_ref: input.orderId, ...(input.code ? { access_code: input.code } : {}) });
  if (error) throw new Error(error.message);
  return trackedOrderSchema.parse(data);
}