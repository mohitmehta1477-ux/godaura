import { describe, expect, it } from "vitest";
import { isPaidOrder, rangeBounds, summarizeOrders, toDateInput } from "@/lib/admin-dashboard";

const now = new Date(2026, 9, 21, 14, 30);
const at = (day: number, hour = 12) => new Date(2026, 9, day, hour).toISOString();

describe("admin dashboard ranges", () => {
  it("Last 7 Days covers 15 Oct through today", () => {
    const { start, end } = rangeBounds("7d", now);
    expect(toDateInput(start)).toBe("2026-10-15");
    expect(toDateInput(end)).toBe("2026-10-22");
  });

  it("Yesterday is only the previous day", () => {
    const { start, end } = rangeBounds("yesterday", now);
    expect(toDateInput(start)).toBe("2026-10-20");
    expect(toDateInput(end)).toBe("2026-10-21");
  });

  it("Current Month starts on the 1st", () => {
    expect(toDateInput(rangeBounds("month", now).start)).toBe("2026-10-01");
  });

  it("Custom range includes the end date", () => {
    const { start, end } = rangeBounds("custom", now, { from: "2026-10-05", to: "2026-10-10" });
    expect(toDateInput(start)).toBe("2026-10-05");
    expect(toDateInput(end)).toBe("2026-10-11");
  });
});

describe("admin dashboard totals", () => {
  it("excludes cancelled orders from revenue and orders outside the range", () => {
    const { start, end } = rangeBounds("7d", now);
    const s = summarizeOrders(
      [
        { created_at: at(20), total: 899, status: "pending" },
        { created_at: at(19), total: 500, status: "cancelled" },
        { created_at: at(10), total: 1000, status: "pending" },
      ],
      start,
      end,
    );
    expect(s.totalOrders).toBe(2);
    expect(s.revenue).toBe(899);
    expect(s.series).toHaveLength(7);
  });

  it("counts paid online orders and delivered cash orders as paid revenue", () => {
    expect(isPaidOrder({ created_at: at(20), total: 1, status: "pending", payment_method: "razorpay", payment_status: "paid" })).toBe(true);
    expect(isPaidOrder({ created_at: at(20), total: 1, status: "pending", payment_method: "cod" })).toBe(false);
    expect(isPaidOrder({ created_at: at(20), total: 1, status: "delivered", payment_method: "cod" })).toBe(true);
  });
});
