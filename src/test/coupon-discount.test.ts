import { describe, expect, it, vi } from "vitest";

vi.mock("@/server-db/db.server", () => ({ db: vi.fn(), q: vi.fn(), tx: vi.fn() }));
vi.mock("@/server-db/engine.server", () => ({ DbErr: class extends Error {} }));

const { couponDiscount } = await import("@/server-db/rpc.server");

describe("coupon discount", () => {
  it("10% of ₹899 rounds to ₹90", () => expect(couponDiscount("percent", 10, null, 899)).toBe(90));
  it("respects the maximum discount", () => expect(couponDiscount("percent", 50, 300, 2000)).toBe(300));
  it("flat discount never exceeds the bag total", () => expect(couponDiscount("flat", 500, null, 300)).toBe(300));
});
