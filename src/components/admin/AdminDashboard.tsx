import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  FolderOpen,
  IndianRupee,
  Package,
  RotateCcw,
  ShoppingCart,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/cart";
import { cn } from "@/lib/utils";
import {
  RANGE_OPTIONS,
  rangeBounds,
  summarizeOrders,
  toDateInput,
  type DashboardOrder,
  type RangeKey,
} from "@/lib/admin-dashboard";
import { Input } from "@/components/ui/input";

type RecentOrder = DashboardOrder & { id: string; customer_name: string };

export function AdminDashboard({
  orders,
  productCount,
  categoryCount,
  onOpenOrders,
}: {
  orders: RecentOrder[];
  productCount: number;
  categoryCount: number;
  onOpenOrders: () => void;
}) {
  const [range, setRange] = useState<RangeKey>("7d");
  const [custom, setCustom] = useState(() => {
    const today = toDateInput(new Date());
    return { from: today, to: today };
  });

  const { data: openRequests = 0 } = useQuery({
    queryKey: ["admin-open-request-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("order_requests")
        .select("id", { count: "exact", head: true })
        .not("status", "in", "(rejected,refunded,exchanged,closed)");
      if (error) throw error;
      return count ?? 0;
    },
  });

  const label = RANGE_OPTIONS.find((r) => r.key === range)?.label ?? "";
  const { summary, inRange } = useMemo(() => {
    const { start, end } = rangeBounds(range, new Date(), custom);
    const list = orders.filter((o) => {
      const d = new Date(o.created_at);
      return d >= start && d < end;
    });
    return { summary: summarizeOrders(orders, start, end), inRange: list };
  }, [orders, range, custom]);

  const stats: { label: string; value: string; icon: LucideIcon; tone: string }[] = [
    { label: "Total Orders", value: String(summary.totalOrders), icon: ShoppingCart, tone: "bg-accent text-accent-foreground" },
    { label: "Total Revenue", value: formatPrice(summary.revenue), icon: IndianRupee, tone: "bg-primary/20 text-gold-soft" },
    { label: "Paid Revenue", value: formatPrice(summary.paidRevenue), icon: TrendingUp, tone: "bg-whatsapp/15 text-whatsapp" },
    { label: "Products", value: String(productCount), icon: Package, tone: "bg-secondary text-foreground" },
    { label: "Categories", value: String(categoryCount), icon: FolderOpen, tone: "bg-muted/60 text-foreground" },
    { label: "Open Returns", value: String(openRequests), icon: RotateCcw, tone: "bg-destructive/10 text-destructive" },
  ];

  const tick = { fontSize: 12, fill: "var(--color-muted-foreground)" };

  return (
    <div>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold normal-case tracking-normal sm:text-4xl">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-muted-foreground">Sales analysis for {label}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-2 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {RANGE_OPTIONS.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  range === r.key
                    ? "border-primary bg-primary font-medium text-primary-foreground"
                    : "border-border bg-background hover:bg-accent",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          {range === "custom" && (
            <div className="mt-2 flex flex-wrap items-center gap-2 px-1 pb-1 text-sm">
              <Input
                type="date"
                aria-label="From date"
                value={custom.from}
                onChange={(e) => setCustom({ ...custom, from: e.target.value })}
                className="h-9 w-auto"
              />
              <span className="text-muted-foreground">to</span>
              <Input
                type="date"
                aria-label="To date"
                value={custom.to}
                onChange={(e) => setCustom({ ...custom, to: e.target.value })}
                className="h-9 w-auto"
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
            <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", s.tone)}>
              <s.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-2xl font-semibold">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="font-display text-xl font-semibold normal-case tracking-normal">Revenue ({label})</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={tick} tickLine={false} minTickGap={16} />
                <YAxis tick={tick} tickLine={false} width={56} allowDecimals={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(v: number) => [formatPrice(v), "Revenue"]}
                  contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }}
                />
                <Line type="monotone" dataKey="revenue" stroke="var(--color-gold-soft)" strokeWidth={2.5} dot={{ r: 3, fill: "var(--color-gold-soft)" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="font-display text-xl font-semibold normal-case tracking-normal">Orders ({label})</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={tick} tickLine={false} minTickGap={16} />
                <YAxis tick={tick} tickLine={false} width={40} allowDecimals={false} />
                <Tooltip
                  formatter={(v: number) => [v, "Orders"]}
                  contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }}
                />
                <Bar dataKey="orders" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold normal-case tracking-normal">Recent Orders</h2>
          <button type="button" onClick={onOpenOrders} className="text-sm font-medium text-gold-soft hover:underline">
            View all
          </button>
        </div>
        {inRange.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No orders in this period.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {inRange.slice(0, 6).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-medium">{o.customer_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-border px-2.5 py-0.5 text-xs capitalize">{o.status}</span>
                  <span className="font-medium">{formatPrice(Number(o.total))}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
