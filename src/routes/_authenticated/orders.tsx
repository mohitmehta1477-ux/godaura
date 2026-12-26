import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/cart";
import { useAuth } from "@/hooks/useAuth";
import { OrderTracking } from "@/components/OrderTracking";

export const Route = createFileRoute("/_authenticated/orders")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "My Orders — The Goddess Aura" },
      { name: "description", content: "Track the status of your The Goddess Aura jewellery orders." },
      { property: "og:title", content: "My Orders — The Goddess Aura" },
      { property: "og:description", content: "Track your The Goddess Aura jewellery orders." },
    ],
  }),
  component: Orders,
});

function Orders() {
  const { user } = useAuth();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["my-orders", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("orders")
        .select("id,total,status,created_at,order_items(product_name,quantity,price)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl">My orders</h1>
      <div className="gold-rule mt-4" />
      {isLoading ? (
        <p className="mt-10 text-sm text-muted-foreground">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">You haven't placed an order yet.</p>
      ) : (
        <div className="mt-10 space-y-6">
          {orders.map((o) => (
            <div key={o.id} className="border border-border bg-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs tracking-widest text-muted-foreground uppercase">
                  {new Date(o.created_at).toLocaleDateString("en-IN")} · #{o.id.slice(0, 8)}
                </span>
                <span className="border border-border px-3 py-1 text-xs tracking-widest uppercase">
                  {o.status}
                </span>
              </div>
              <div className="mt-4 space-y-1 text-sm">
                {o.order_items.map((i, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {i.product_name} × {i.quantity}
                    </span>
                    <span>{formatPrice(Number(i.price) * i.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-between border-t border-border pt-3">
                <span>Total</span>
                <span className="font-display text-lg">{formatPrice(Number(o.total))}</span>
              </div>
              <details className="mt-4"><summary className="cursor-pointer text-sm underline">Delivery / return / exchange</summary><div className="mt-5"><OrderTracking orderId={o.id} /></div></details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
