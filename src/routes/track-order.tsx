import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { OrderTracking } from "@/components/OrderTracking";
import { trackingSchema } from "@/lib/orders";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/track-order")({
  head: () => ({ meta: [{ title: "Track your order — The Goddess Aura" }, { name: "description", content: "Track guest and account orders, delivery and return or exchange requests." }, { property: "og:title", content: "Order tracking — The Goddess Aura" }, { property: "og:description", content: "Check delivery and after-sales updates for your jewellery." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: TrackOrder,
});
function TrackOrder() {
  const [id, setId] = useState(""); const [code, setCode] = useState("");
  const [selected, setSelected] = useState<{ orderId: string; code?: string | undefined } | null>(null);
  return <div className="mx-auto max-w-2xl px-4 py-10 sm:py-16"><p className="eyebrow">The Goddess Aura</p><h1 className="mt-2 text-3xl sm:text-4xl">Track your order</h1><div className="gold-rule mt-4" /><form className="my-8 space-y-4" onSubmit={e => { e.preventDefault(); const result = trackingSchema.safeParse({ orderId: id.trim(), code: code.trim() || undefined }); if (!result.success) { toast.error("Enter the full order ID and tracking code from your confirmation"); return; } setSelected(result.data); }}><div className="space-y-2"><Label htmlFor="order-id">Order ID</Label><Input id="order-id" required value={id} onChange={e => setId(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="tracking-code">Guest tracking code</Label><Input id="tracking-code" value={code} onChange={e => setCode(e.target.value)} /></div><Button type="submit">Track order</Button><Button asChild variant="link"><Link to="/orders">My account orders</Link></Button></form>{selected && <OrderTracking key={`${selected.orderId}-${selected.code}`} orderId={selected.orderId} code={selected.code} />}</div>;
}