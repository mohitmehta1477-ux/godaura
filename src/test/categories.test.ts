import { describe, expect, it } from "vitest";
import { categoryIds, primaryCategories, primaryCategoryId, type CategoryRow } from "@/lib/categories";

const categories: CategoryRow[] = [
  { id: "primary", name: "Necklaces", slug: "necklaces", parent_id: null },
  { id: "sub", name: "Chokers", slug: "chokers", parent_id: "primary" },
  { id: "other", name: "Earrings", slug: "earrings", parent_id: null },
];

describe("primary categories and subcategories", () => {
  it("shows only primary categories in home tabs", () => {
    expect(primaryCategories(categories).map((category) => category.name)).toEqual(["Necklaces", "Earrings"]);
  });
  it("includes subcategory products under the primary category", () => {
    expect(categoryIds(categories, "primary")).toEqual(["primary", "sub"]);
    expect(categoryIds(categories, "sub")).toEqual(["sub"]);
  });
  it("selects the parent when editing a subcategory product", () => {
    expect(primaryCategoryId(categories, "sub")).toBe("primary");
    expect(primaryCategoryId(categories, "other")).toBe("other");
  });
});