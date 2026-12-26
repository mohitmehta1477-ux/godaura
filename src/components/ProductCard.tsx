import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { formatPrice, useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/StarRating";
import { useWishlist } from "@/lib/wishlist";

export type ProductRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  image_url: string;
  stock: number;
  rating?: number | null;
  rating_count?: number | null;
};

export function ProductCard({ product }: { product: ProductRow }) {
  const { add } = useCart();
  const wishlist = useWishlist();
  const saved = wishlist.has(product.id);
  const off =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(100 - (product.price / product.compare_at_price) * 100)
      : null;

  return (
    <div className="group relative min-w-0">
      <button
        type="button"
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        aria-pressed={saved}
        onClick={() => {
          wishlist.toggle(product.id);
          toast.success(saved ? "Removed from wishlist" : "Saved to wishlist");
        }}
        className="absolute top-1.5 right-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm transition-colors hover:text-primary sm:top-3 sm:right-3 sm:h-9 sm:w-9"
      >
        <Heart className={`h-4 w-4 ${saved ? "fill-primary text-primary" : ""}`} />
      </button>
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="block"
      >
        <div className="relative overflow-hidden bg-secondary">
          <img
            src={product.image_url || "/images/p1.jpg"}
            alt={product.name}
            loading="lazy"
            className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          {off ? (
            <span className="absolute top-1.5 left-1.5 bg-foreground px-1.5 py-0.5 text-[0.5rem] tracking-wider text-cream uppercase sm:top-3 sm:left-3 sm:px-2 sm:py-1 sm:text-[0.65rem] sm:tracking-widest">
              {off}% off
            </span>
          ) : null}
          {product.stock <= 0 ? (
            <span className="absolute inset-x-0 bottom-0 bg-foreground/80 py-1.5 text-center text-[0.5rem] tracking-wider text-background uppercase sm:py-2 sm:text-[0.65rem] sm:tracking-widest">
              Sold out
            </span>
          ) : null}
        </div>
        <h3 className="mt-2 min-h-10 font-display text-sm leading-5 line-clamp-2 sm:mt-4 sm:min-h-14 sm:text-lg sm:leading-7">
          {product.name}
        </h3>
        <StarRating rating={Number(product.rating ?? 0)} count={product.rating_count} size="xs" className="mt-1" />
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs tabular-nums sm:text-sm">
          <span>{formatPrice(product.price)}</span>
          {product.compare_at_price ? (
            <span className="text-muted-foreground line-through">
              {formatPrice(product.compare_at_price)}
            </span>
          ) : null}
        </div>
      </Link>
      <Button
        size="sm"
        className="mt-3 h-10 w-full gap-1 px-1 text-[0.7rem] sm:gap-2 sm:px-4 sm:text-sm"
        disabled={product.stock <= 0}
        onClick={() => {
          add(
            {
              id: product.id,
              name: product.name,
              slug: product.slug,
              price: Number(product.price),
              image_url: product.image_url,
            },
            1,
          );
          toast.success("Added to your bag");
        }}
      >
        <ShoppingBag className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
        {product.stock > 0 ? "Add to cart" : "Sold out"}
      </Button>
    </div>
  );
}
