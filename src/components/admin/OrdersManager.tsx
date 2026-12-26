import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"] as const;
const FLOW = ["pending", "confirmed", "packed", "shipped", "delivered"];

type Order = {
  id: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  total: number;
  status: string;
  created_at: string;
  courier?: string;
  tracking_number?: string;
  admin_notes?: string;
  shipped_at?: string | null;
  delivered_at?: string | null;
  order_items: { product_name: string; quantity: number; price: number }[];
};

export function OrdersManager({ orders }: { orders: Order[] }) {
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    for (const s of STATUSES) c[s] = orders.filter((o) => o.status === s).length;
    return c;
  }, [orders]);

  const list = orders.filter((o) => {
    if (filter !== "all" && o.status !== filter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [o.customer_name, o.email, o.phone, o.id, o.tracking_number ?? ""].some((v) =>
      v.toLowerCase().includes(q),
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(["all", ...STATUSES] as string[]).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={filter === s ? "default" : "outline"}
            onClick={() => setFilter(s)}
            className="capitalize"
          >
            {s} ({counts[s] ?? 0})
          </Button>
        ))}
      </div>
      <Input
        placeholder="Search by name, phone, email, order ID or tracking no."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No orders found.</p>
      ) : (
        list.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            open={openId === o.id}
            onToggle={() => setOpenId(openId === o.id ? null : o.id)}
          />
        ))
      )}
    </div>
  );
}

function OrderCard({ order: o, open, onToggle }: { order: Order; open: boolean; onToggle: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    status: o.status,
    courier: o.courier ?? "",
    tracking_number: o.tracking_number ?? "",
    admin_notes: o.admin_notes ?? "",
  });

  const save = useMutation({
    mutationFn: async (values: typeof form) => {
      const now = new Date().toISOString();
      const patch: typeof values & { updated_at: string; shipped_at?: string; delivered_at?: string } = { ...values, updated_at: now };
      if (values.status === "shipped" && !o.shipped_at) patch.shipped_at = now;
      if (values.status === "delivered") {
        if (!o.delivered_at) patch.delivered_at = now;
        if (!o.shipped_at) patch.shipped_at = now;
      }
      const { error } = await supabase.from("orders").update(patch).eq("id", o.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Order updated");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const step = FLOW.indexOf(o.status);
  const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString("en-IN") : "—");

  return (
    <div className="border border-border bg-card">
      <Button type="button" variant="ghost" onClick={onToggle} className="flex h-auto w-full flex-wrap items-center justify-between gap-3 whitespace-normal p-5 text-left">
        <div>
          <p className="font-display text-lg">{o.customer_name}</p>
          <p className="text-xs text-muted-foreground">
            #{o.id.slice(0, 8).toUpperCase()} · {new Date(o.created_at).toLocaleDateString("en-IN")} ·{" "}
            {o.order_items.length} item(s)
            {(() => {
              const x = o as { coupon_code?: string; discount?: number; shipping_fee?: number };
              return `${x.coupon_code ? ` · coupon ${x.coupon_code} (−${formatPrice(Number(x.discount ?? 0))})` : ""}${Number(x.shipping_fee ?? 0) > 0 ? ` · shipping ${formatPrice(Number(x.shipping_fee))}` : ""}`;
            })()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="border border-border px-2 py-1 text-xs uppercase tracking-wide">{o.status}</span><span className="border border-border px-2 py-1 text-xs uppercase tracking-wide">{(o as { payment_method?: string }).payment_method === "razorpay" ? `Online · ${(o as { payment_status?: string }).payment_status}` : "COD"}</span>
          <span className="font-display text-xl">{formatPrice(Number(o.total))}</span>
        </div>
      </Button>

      {o.status !== "cancelled" && (
        <div className="flex gap-1 px-5 pb-4">
          {FLOW.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-1.5 ${i <= step ? "bg-primary" : "bg-muted"}`} />
              <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">{s}</p>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="grid gap-6 border-t border-border p-5 md:grid-cols-2">
          <div className="space-y-3 text-sm">
            <div>
              <p className="eyebrow">Customer</p>
              <p>{o.phone} · {o.email}</p>
              <p className="text-muted-foreground">{o.address}, {o.city} — {o.pincode}</p>
            </div>
            <div>
              <p className="eyebrow">Items</p>
              {o.order_items.map((i, idx) => (
                <p key={idx} className="flex justify-between">
                  <span>{i.product_name} × {i.quantity}</span>
                  <span>{formatPrice(Number(i.price) * i.quantity)}</span>
                </p>
              ))}
            </div>
            <div>
              <p className="eyebrow">Timeline</p>
              <p className="text-muted-foreground">Placed: {fmt(o.created_at)}</p>
              <p className="text-muted-foreground">Shipped: {fmt(o.shipped_at)}</p>
              <p className="text-muted-foreground">Delivered: {fmt(o.delivered_at)}</p>
            </div>
          </div>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(form);
            }}
          >
            <div className="space-y-1">
              <Label htmlFor={`order-status-${o.id}`}>Status</Label>
              <select
                id={`order-status-${o.id}`}
                className="h-9 w-full border border-input bg-background px-2 text-sm capitalize"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Courier</Label>
              <Input value={form.courier} placeholder="e.g. Delhivery, Blue Dart" onChange={(e) => setForm({ ...form, courier: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Tracking number</Label>
              <Input value={form.tracking_number} onChange={(e) => setForm({ ...form, tracking_number: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Internal notes</Label>
              <Textarea rows={3} value={form.admin_notes} onChange={(e) => setForm({ ...form, admin_notes: e.target.value })} />
            </div>
            <Button type="submit" disabled={save.isPending}>Save changes</Button>
          </form>
        </div>
      )}
    </div>
  );
}
