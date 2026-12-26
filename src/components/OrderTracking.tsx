import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Package, Truck, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchTrackedOrder, requestSchema } from "@/lib/orders";
import { formatPrice } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Link } from "@tanstack/react-router";

export function OrderTracking({ orderId, code }: { orderId: string; code?: string | undefined }) {
  const qc = useQueryClient();
  const { data: order, error, isLoading } = useQuery({ queryKey: ["track-order", orderId, code], queryFn: () => fetchTrackedOrder(orderId, code), retry: false });
  const [kind, setKind] = useState<"return" | "exchange">("return");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const values = requestSchema.parse({ kind, reason });
      const { error } = await supabase.rpc("submit_order_request", { order_ref: orderId, access_code: code ?? "00000000-0000-0000-0000-000000000000", request_kind: values.kind, request_reason: values.reason });
      if (error) throw error;
      toast.success("Request sent to the store"); setReason("");
      await qc.invalidateQueries({ queryKey: ["track-order", orderId] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not send request"); }
    finally { setBusy(false); }
  }
  if (isLoading) return <p className="py-6 text-muted-foreground">Loading order…</p>;
  if (error || !order) return <p role="alert" className="py-6 text-destructive">{error?.message ?? "Order not found"}</p>;
  const steps = ["pending", "confirmed", "packed", "shipped", "delivered"];
  const openRequest = order.requests.some(r => !["rejected", "refunded", "exchanged", "closed"].includes(r.status));
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4"><div><p className="eyebrow">Order</p><p className="break-all text-sm">{order.id}</p></div><span className="bg-secondary px-3 py-2 text-sm capitalize">{order.status}</span></div>
    {order.status !== "cancelled" && <ol className="grid grid-cols-5 gap-1">{steps.map((step, i) => <li key={step}><div className={`h-1.5 ${i <= steps.indexOf(order.status) ? "bg-primary" : "bg-muted"}`} /><p className="mt-2 break-words text-[10px] capitalize sm:text-xs">{step}</p></li>)}</ol>}
    <div className="space-y-2 text-sm"><p className="flex items-center gap-2"><Package className="h-4 w-4" />Placed {new Date(order.created_at).toLocaleDateString("en-IN")}</p>{order.courier && <p className="flex items-center gap-2"><Truck className="h-4 w-4" />{order.courier}</p>}{order.tracking_number && <p className="break-all">Courier tracking: {order.tracking_number}</p>}{order.shipped_at && <p>Shipped: {new Date(order.shipped_at).toLocaleDateString("en-IN")}</p>}{order.delivered_at && <p>Delivered: {new Date(order.delivered_at).toLocaleDateString("en-IN")}</p>}</div>
    <div className="space-y-3 border-y border-border py-4">{order.items.map((i, idx) => <div key={idx} className="flex justify-between gap-4 text-sm"><span>{i.product_name} × {i.quantity}</span><span className="shrink-0">{formatPrice(i.price * i.quantity)}</span></div>)}{order.discount > 0 && <p className="flex justify-between text-sm text-primary"><span>Coupon{order.coupon_code ? ` (${order.coupon_code})` : ""}</span><span>− {formatPrice(order.discount)}</span></p>}{order.subtotal > 0 && <p className="flex justify-between text-sm"><span>Shipping</span><span>{order.shipping_fee > 0 ? formatPrice(order.shipping_fee) : "Free"}</span></p>}<p className="flex justify-between font-medium"><span>Total</span><span>{formatPrice(order.total)}</span></p></div>
    {order.requests.map(r => <div key={r.id} className="border border-border bg-card p-4"><p className="flex items-center gap-2 font-medium capitalize"><RotateCcw className="h-4 w-4" />{r.kind} · {r.status.replaceAll("_", " ")}</p><p className="mt-2 text-sm">{r.reason}</p>{r.customer_update && <p className="mt-3 text-sm text-muted-foreground">Store update: {r.customer_update}</p>}</div>)}
    {order.status === "delivered" && !openRequest && <form onSubmit={submit} className="space-y-4"><h2 className="text-xl">Return or exchange</h2><div className="flex gap-2">{(["return", "exchange"] as const).map(k => <Button key={k} type="button" variant={kind === k ? "default" : "outline"} onClick={() => setKind(k)} className="capitalize">{k}</Button>)}</div><Label htmlFor={`reason-${orderId}`}>Reason / exchange preference</Label><Textarea id={`reason-${orderId}`} required maxLength={2000} value={reason} onChange={e => setReason(e.target.value)} /><Button disabled={busy} type="submit">{busy ? "Sending…" : "Submit request"}</Button></form>}
    <Link to="/returns" className="inline-block text-sm underline">Return & exchange policy</Link>
  </div>;
}