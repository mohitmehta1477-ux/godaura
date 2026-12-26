import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { type ProductRow } from "@/components/ProductCard";
import { ProductBrowser } from "@/components/ProductBrowser";
import { categoryIds, primaryCategories, primaryCategoryId, useCategories } from "@/lib/categories";

function prettify(slug: string) {
  return slug.split("-").filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export const Route = createFileRoute("/category/$slug")({
  head: ({ params }) => ({ meta: [
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { title: `${prettify(params.slug)} — The Goddess Aura` },
    { name: "description", content: `Shop handcrafted ${prettify(params.slug).toLowerCase()} by The Goddess Aura.` },
    { property: "og:title", content: `${prettify(params.slug)} — The Goddess Aura` },
    { property: "og:description", content: `Handcrafted ${prettify(params.slug).toLowerCase()}, made in India.` },
  ] }),
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { data: categories = [], isLoading: loadingCategories } = useCategories();
  const { data: allProducts = [], isLoading } = useQuery({
    queryKey: ["products", "shop-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products")
        .select("id,name,slug,price,compare_at_price,image_url,stock,category_id,rating,rating_count,description")
        .eq("is_active", true).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as (ProductRow & { category_id: string | null })[];
    },
  });
  const active = categories.find((category) => category.slug === slug);
  const parentId = primaryCategoryId(categories, active?.id ?? "");
  const parent = categories.find((category) => category.id === parentId);
  const children = categories.filter((category) => category.parent_id === parentId);
  const ids = active ? categoryIds(categories, active.id) : [];
  const products = allProducts.filter((product) => product.category_id && ids.includes(product.category_id));
  const pending = isLoading || loadingCategories;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
      <nav aria-label="Primary categories" className="sticky top-[var(--site-header-height)] z-40 -mx-4 overflow-x-auto border-b border-border bg-surface px-4 sm:-mx-8 sm:px-8">
        <div className="flex w-max min-w-full justify-center gap-5 py-3">
          {primaryCategories(categories).map((category) => <Link key={category.id} to="/category/$slug" params={{ slug: category.slug }} className={`shrink-0 border-b py-1 text-xs uppercase sm:text-sm ${category.id === parentId ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}>{category.name}</Link>)}
        </div>
      </nav>
      <div className="py-6 text-center sm:py-8">
        {active?.parent_id && parent ? <Link to="/category/$slug" params={{ slug: parent.slug }} className="text-xs text-muted-foreground">{parent.name}</Link> : null}
        <h1 className="font-display text-3xl sm:text-4xl">{active?.name ?? prettify(slug)}</h1>
        {children.length > 0 && parent ? <nav aria-label="Subcategories" className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
          <Link to="/category/$slug" params={{ slug: parent.slug }} className={`text-sm ${active?.id === parent.id ? "underline underline-offset-4" : "text-muted-foreground"}`}>All {parent.name}</Link>
          {children.map((category) => <Link key={category.id} to="/category/$slug" params={{ slug: category.slug }} className={`text-sm ${category.id === active?.id ? "underline underline-offset-4" : "text-muted-foreground"}`}>{category.name}</Link>)}
        </nav> : null}
      </div>
      <ProductBrowser
        products={products}
        pending={pending}
        empty={<>Nothing here yet. <Link to="/shop" className="underline">See all jewellery</Link></>}
      />
    </div>
  );
}
