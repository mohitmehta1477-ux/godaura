import { useState, type ReactNode } from "react";
import { SlidersHorizontal, Star } from "lucide-react";
import { ProductCard, type ProductRow } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RATING_FILTERS, filterProducts, type ProductSort } from "@/lib/product-filters";

type Row = ProductRow & { description?: string | null };

export function ProductBrowser({
  products,
  pending,
  query = "",
  empty,
  gridClassName = "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4",
}: {
  products: Row[];
  pending: boolean;
  query?: string;
  empty: ReactNode;
  gridClassName?: string;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [inStock, setInStock] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState<ProductSort>("newest");
  const list = filterProducts(products, { inStock, minRating, sort, query });
  const activeFilters = Number(inStock) + Number(minRating > 0);

  return (
    <div>
      <div className="flex items-center justify-between gap-3 pb-4">
        <Button
          variant="ghost"
          className="gap-2 px-0"
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-controls="product-filters"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filter{activeFilters ? ` (${activeFilters})` : ""}
        </Button>
        <span className="text-xs text-muted-foreground">{pending ? "Loading…" : `${list.length} pieces`}</span>
        <Select value={sort} onValueChange={(v) => setSort(v as ProductSort)}>
          <SelectTrigger aria-label="Sort products" className="w-auto gap-2 border-0 shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="rating">Top rated</SelectItem>
            <SelectItem value="price-low">Price: low to high</SelectItem>
            <SelectItem value="price-high">Price: high to low</SelectItem>
            <SelectItem value="name">Name: A–Z</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {filtersOpen ? (
        <div id="product-filters" className="mb-5 flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-border py-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} />
            In stock only
          </label>
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">Customer rating</legend>
            <span className="text-sm text-muted-foreground">Rating:</span>
            {[0, ...RATING_FILTERS].map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={minRating === r}
                onClick={() => setMinRating(r)}
                className={`flex items-center gap-1 border px-3 py-1.5 text-xs transition-colors ${
                  minRating === r ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"
                }`}
              >
                {r === 0 ? "Any" : (
                  <>
                    {r}
                    <Star className="h-3 w-3" fill="currentColor" strokeWidth={0} />& up
                  </>
                )}
              </button>
            ))}
          </fieldset>
          {activeFilters ? (
            <button
              type="button"
              className="text-xs underline underline-offset-4"
              onClick={() => {
                setInStock(false);
                setMinRating(0);
              }}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}
      {pending ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Loading…</p>
      ) : list.length === 0 ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          {products.length > 0 && (activeFilters || query) ? "No pieces match these filters." : empty}
        </div>
      ) : (
        <div className={gridClassName}>
          {list.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
