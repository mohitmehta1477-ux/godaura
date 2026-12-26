import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard, type ProductRow } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/lib/wishlist";

export const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Your wishlist — The Goddess Aura" },
      { name: "description", content: "Jewellery you've saved for later at The Goddess Aura." },
      { property: "og:title", content: "Your wishlist — The Goddess Aura" },
      { property: "og:description", content: "Pieces you've saved for later." },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const { ids } = useWishlist();
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["wishlist-products", ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,slug,price,compare_at_price,image_url,stock,rating,rating_count")
        .in("id", ids)
        .eq("is_active", true);
      if (error) throw error;
      const rows = (data ?? []) as ProductRow[];
      return ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is ProductRow => !!r);
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
      <div className="text-center">
        <p className="eyebrow">Saved for later</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl">Your wishlist</h1>
        <div className="gold-rule mx-auto mt-4" />
        <p className="mt-3 text-xs text-muted-foreground">Saved on this device — no account needed.</p>
      </div>
      {ids.length === 0 ? (
        <div className="py-20 text-center">
          <Heart className="mx-auto h-8 w-8 text-primary" />
          <p className="mt-4 text-muted-foreground">Tap the heart on any piece to save it here.</p>
          <Button asChild className="mt-6">
            <Link to="/shop">Browse jewellery</Link>
          </Button>
        </div>
      ) : isLoading ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Loading…</p>
      ) : products.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          Your saved pieces are no longer available. <Link to="/shop" className="underline">See all jewellery</Link>
        </p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
