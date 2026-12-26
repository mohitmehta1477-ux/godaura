export type RangeKey = "today" | "yesterday" | "7d" | "30d" | "month" | "custom";

export const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "month", label: "Current Month" },
  { key: "custom", label: "Custom Date To Date" },
];

export type DashboardOrder = {
  created_at: string;
  total: number | string;
  status: string;
  payment_method?: string | null;
  payment_status?: string | null;
};

const DAY = 24 * 60 * 60 * 1000;
const MAX_CHART_DAYS = 366;

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function parseDateInput(value: string | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toDateInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Returns a local-time window: start inclusive, end exclusive. */
export function rangeBounds(
  key: RangeKey,
  now: Date,
  custom?: { from: string; to: string },
): { start: Date; end: Date } {
  const today = startOfDay(now);
  switch (key) {
    case "yesterday":
      return { start: addDays(today, -1), end: today };
    case "7d":
      return { start: addDays(today, -6), end: addDays(today, 1) };
    case "30d":
      return { start: addDays(today, -29), end: addDays(today, 1) };
    case "month":
      return { start: new Date(today.getFullYear(), today.getMonth(), 1), end: addDays(today, 1) };
    case "custom": {
      let from = parseDateInput(custom?.from);
      let to = parseDateInput(custom?.to);
      if (!from || !to) return { start: today, end: addDays(today, 1) };
      if (from > to) [from, to] = [to, from];
      return { start: from, end: addDays(to, 1) };
    }
    default:
      return { start: today, end: addDays(today, 1) };
  }
}

/** A cancelled order never counts. Online orders count once paid; cash orders once delivered. */
export function isPaidOrder(o: DashboardOrder) {
  if (o.status === "cancelled") return false;
  if (o.payment_method === "razorpay") return o.payment_status === "paid";
  return o.status === "delivered";
}

export function summarizeOrders(orders: DashboardOrder[], start: Date, end: Date) {
  const days: { key: string; label: string; revenue: number; orders: number }[] = [];
  const spanDays = Math.min(MAX_CHART_DAYS, Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY)));
  const chartStart = addDays(end, -spanDays);
  const index = new Map<string, number>();
  for (let i = 0; i < spanDays; i++) {
    const d = addDays(chartStart, i);
    const key = toDateInput(d);
    index.set(key, days.length);
    days.push({
      key,
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      revenue: 0,
      orders: 0,
    });
  }

  let totalOrders = 0;
  let revenue = 0;
  let paidRevenue = 0;
  for (const o of orders) {
    const placed = new Date(o.created_at);
    if (placed < start || placed >= end) continue;
    totalOrders += 1;
    const amount = o.status === "cancelled" ? 0 : Number(o.total) || 0;
    revenue += amount;
    if (isPaidOrder(o)) paidRevenue += amount;
    const slot = index.get(toDateInput(placed));
    const day = slot === undefined ? undefined : days[slot];
    if (day) {
      day.orders += 1;
      day.revenue += amount;
    }
  }
  return { totalOrders, revenue, paidRevenue, series: days };
}
