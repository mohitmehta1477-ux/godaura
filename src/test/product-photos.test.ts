import { describe, expect, it } from "vitest";
import { PRODUCT_PHOTO_LIMIT, addPhotos, makeMainPhoto, movePhoto, productImages, removePhoto } from "@/lib/product-photos";

describe("product photos", () => {
  it("falls back to the old single photo when a product has no photo list", () => {
    expect(productImages({ images: [], image_url: "/images/p1.jpg" })).toEqual(["/images/p1.jpg"]);
    expect(productImages({ images: ["a", "b"], image_url: "a" })).toEqual(["a", "b"]);
  });
  it("adds several photos, skips duplicates, and stops at 12", () => {
    expect(addPhotos(["a"], ["b", "a", "c"])).toEqual(["a", "b", "c"]);
    const many = Array.from({ length: 20 }, (_, i) => `p${i}`);
    expect(addPhotos([], many)).toHaveLength(PRODUCT_PHOTO_LIMIT);
    expect(PRODUCT_PHOTO_LIMIT).toBe(12);
  });
  it("makes a chosen photo the main (first) one", () => {
    expect(makeMainPhoto(["a", "b", "c"], 2)).toEqual(["c", "a", "b"]);
  });
  it("moves and removes photos", () => {
    expect(movePhoto(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    expect(movePhoto(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(removePhoto(["a", "b", "c"], 1)).toEqual(["a", "c"]);
  });
});
