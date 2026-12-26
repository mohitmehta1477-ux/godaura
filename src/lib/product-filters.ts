export type FilterableProduct = {
  name: string;
  description?: string | null;
  price: number | string;
  stock: number;
  rating?: number | string | null;
  rating_count?: number | null;
};

export type ProductSort = "newest" | "price-low" | "price-high" | "name" | "rating";

export type ProductFilters = {
  inStock?: boolean;
  /** 0 = any rating; otherwise minimum stars, e.g. 4 for "4★ & up". */
  minRating?: number;
  sort?: ProductSort;
  query?: string;
};

export const RATING_FILTERS = [4, 3] as const;

export function matchesSearch(product: FilterableProduct, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = `${product.name} ${product.description ?? ""}`.toLowerCase();
  return words.every((w) => haystack.includes(w));
}

/** Filters and sorts a product list without changing the original (newest order is kept as given). */
export function filterProducts<T extends FilterableProduct>(products: T[], filters: ProductFilters): T[] {
  const minRating = filters.minRating ?? 0;
  const list = products.filter(
    (p) =>
      (!filters.inStock || p.stock > 0) &&
      (minRating <= 0 || Number(p.rating ?? 0) >= minRating) &&
      matchesSearch(p, filters.query ?? ""),
  );
  const sort = filters.sort ?? "newest";
  if (sort === "price-low") list.sort((a, b) => Number(a.price) - Number(b.price));
  if (sort === "price-high") list.sort((a, b) => Number(b.price) - Number(a.price));
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "rating")
    list.sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0) || (b.rating_count ?? 0) - (a.rating_count ?? 0));
  return list;
}
