import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { type ProductRow } from "@/components/ProductCard";
import { ProductBrowser } from "@/components/ProductBrowser";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { primaryCategories, useCategories } from "@/lib/categories";

export const Route = createFileRoute("/shop")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = typeof search["q"] === "string" ? search["q"].trim().slice(0, 80) : "";
    return q ? { q } : {};
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Shop Artificial Jewellery — The Goddess Aura" },
      {
        name: "description",
        content:
          "Browse necklaces, earrings, bangles and bridal jewellery sets. Handcrafted artificial jewellery with free shipping over ₹1499.",
      },
      { property: "og:title", content: "Shop Artificial Jewellery — The Goddess Aura" },
      {
        property: "og:description",
        content: "Necklaces, earrings, bangles and bridal sets, handcrafted in India.",
      },
    ],
  }),
  component: Shop,
  errorComponent: ({ error }) => (
    <div role="alert" className="mx-auto max-w-6xl px-4 py-24 text-center">
      {error instanceof Error ? error.message : String(error)}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center">No products found.</div>
  ),
});

function Shop() {
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate({ from: "/shop" });
  const { data: categories = [] } = useCategories();
  const cats = primaryCategories(categories);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products", "shop-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,slug,price,compare_at_price,image_url,stock,category_id,rating,rating_count,description")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as (ProductRow & { category_id: string | null })[];
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-3 py-7 sm:px-4 sm:py-16">
      <div className="text-center">
        <p className="eyebrow">The collection</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">All jewellery</h1>
        <div className="gold-rule mx-auto mt-4" />
      </div>

      {/* Category tabs — each opens its own page */}
      <div className="sticky top-[var(--site-header-height)] z-40 -mx-3 mt-6 border-y border-border/60 bg-surface px-3 py-2 shadow-sm sm:-mx-4 sm:mt-8 sm:px-4 sm:py-3">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible sm:pb-0">
          {cats.map((c) => (
            <Link
              key={c.slug}
              to="/category/$slug"
              params={{ slug: c.slug }}
              className="flex min-h-10 shrink-0 items-center border border-border bg-card/85 px-3 py-2 text-xs tracking-normal whitespace-nowrap uppercase transition-colors hover:border-primary sm:px-4 sm:py-2 sm:text-xs sm:tracking-[0.2em]"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      <form
        role="search"
        className="relative mx-auto mt-6 max-w-md"
        onSubmit={(e) => e.preventDefault()}
      >
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search jewellery"
          placeholder="Search jewellery — e.g. jhumka, kundan"
          className="pr-9 pl-9"
          value={q}
          onChange={(e) => navigate({ search: e.target.value ? { q: e.target.value } : {}, replace: true })}
        />
        {q ? (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => navigate({ search: {}, replace: true })}
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </form>

      <div className="mt-6">
        {q ? <p className="mb-3 text-sm text-muted-foreground">Results for “{q}”</p> : null}
        <ProductBrowser
          products={products}
          pending={isLoading}
          query={q}
          empty="Nothing here yet."
          gridClassName="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4"
        />
      </div>
    </div>
  );
}
