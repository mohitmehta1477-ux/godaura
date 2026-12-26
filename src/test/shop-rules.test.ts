import { describe, expect, it } from "vitest";
import { filterProducts } from "@/lib/product-filters";
import { toggleInList, parseWishlist } from "@/lib/wishlist";
import { amountForFreeShipping } from "@/lib/pricing";
import { settingAmount } from "@/lib/settings";

const products = [
  { name: "Kundan Choker", description: "pearl", price: 2499, stock: 5, rating: 4.8, rating_count: 126 },
  { name: "Jhumka Earrings", description: "antique gold", price: 899, stock: 0, rating: 4.7, rating_count: 214 },
  { name: "Pearl Necklace", description: "rose gold", price: 1599, stock: 3, rating: 3.6, rating_count: 20 },
  { name: "Plain Kada", description: "", price: 499, stock: 2, rating: 0, rating_count: 0 },
];

describe("category rating filter", () => {
  it("4★ & up keeps only products rated 4 or more", () => {
    expect(filterProducts(products, { minRating: 4 }).map((p) => p.name)).toEqual(["Kundan Choker", "Jhumka Earrings"]);
  });
  it("3★ & up includes 3.6 but not unrated products", () => {
    expect(filterProducts(products, { minRating: 3 })).toHaveLength(3);
  });
  it("Top rated sorts highest rating first", () => {
    expect(filterProducts(products, { sort: "rating" })[0]?.name).toBe("Kundan Choker");
  });
  it("search matches name or description words", () => {
    expect(filterProducts(products, { query: "gold" }).map((p) => p.name)).toEqual(["Jhumka Earrings", "Pearl Necklace"]);
    expect(filterProducts(products, { query: "pearl", inStock: true })).toHaveLength(2);
  });
});

describe("wishlist", () => {
  it("toggles a product in and out", () => {
    expect(toggleInList(["a"], "b")).toEqual(["b", "a"]);
    expect(toggleInList(["b", "a"], "b")).toEqual(["a"]);
  });
  it("ignores broken saved data", () => {
    expect(parseWishlist("not json")).toEqual([]);
    expect(parseWishlist('["x", 3]')).toEqual(["x"]);
  });
});

describe("shipping", () => {
  it("shows how much more is needed for free shipping at ₹1499", () => {
    expect(amountForFreeShipping(1299, 1499)).toBe(200);
    expect(amountForFreeShipping(1499, 1499)).toBe(0);
  });
  it("falls back to defaults for blank or bad admin amounts", () => {
    expect(settingAmount("", 99)).toBe(99);
    expect(settingAmount("abc", 1499)).toBe(1499);
    expect(settingAmount("149", 99)).toBe(149);
  });
});
