import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  Minus,
  Plus,
  Heart,
  Truck,
  RotateCcw,
  ShieldCheck,
  Share2,
  Facebook,
  Twitter,
  Link2,
  Check,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCart, formatPrice } from "@/lib/cart";
import { useSettings } from "@/lib/settings";
import { whatsappChatUrl } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ProductCard, type ProductRow } from "@/components/ProductCard";
import { StarRating } from "@/components/StarRating";
import { getProductMeta } from "@/lib/product-meta.functions";
import { useWishlist } from "@/lib/wishlist";
import { settingAmount } from "@/lib/settings";
import { ProductGallery } from "@/components/ProductGallery";
import { productImages } from "@/lib/product-photos";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ params }) => {
    try {
      return await getProductMeta({ data: { slug: params.slug } });
    } catch {
      return null;
    }
  },
  head: ({ params, loaderData }) => {
    const name = loaderData?.name ?? params.slug.replace(/-/g, " ");
    const title = `${name} — The Goddess Aura`;
    const description =
      loaderData?.description ||
      "Handcrafted artificial jewellery by The Goddess Aura. Cash on delivery and easy returns across India.";
    const image = loaderData?.image;
    return {
      meta: [
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(image
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
    };
  },
  component: ProductDetail,
  errorComponent: ({ error }) => (
    <div role="alert" className="mx-auto max-w-6xl px-4 py-24 text-center">
      {error instanceof Error ? error.message : String(error)}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center">Product not found.</div>
  ),
});

function ProductDetail() {
  const { slug } = Route.useParams();
  const { add } = useCart();
  const navigate = useNavigate();
  const setting = useSettings();
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const wishlist = useWishlist();
  const freeShipping = formatPrice(settingAmount(setting("free_shipping_threshold"), 1499));

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: related } = useQuery({
    queryKey: ["related", product?.category_id, product?.id],
    enabled: !!product?.category_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, slug, price, compare_at_price, image_url, stock, rating, rating_count")
        .eq("category_id", product!.category_id!)
        .neq("id", product!.id)
        .limit(4);
      if (error) throw error;
      return data as ProductRow[];
    },
  });

  if (isLoading) {
    return <p className="py-24 text-center text-sm text-muted-foreground">Loading…</p>;
  }

  if (!product) {
    return (
      <div className="py-24 text-center">
        <p>Product not found.</p>
        <Link to="/shop" className="mt-4 inline-block underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const price = Number(product.price);
  const compare = product.compare_at_price ? Number(product.compare_at_price) : null;
  const off =
    compare && compare > price ? Math.round(100 - (price / compare) * 100) : null;

  const addToBag = () => {
    add(
      {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price,
        image_url: product.image_url,
      },
      qty,
    );
  };

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  const waOrderUrl =
    setting("whatsapp_enabled") === "false"
      ? null
      : whatsappChatUrl(
          setting("whatsapp_number"),
          [
            setting("whatsapp_message").trim() ||
              "Hi The Goddess Aura! I'd like to order this piece.",
            "",
            product.name,
            `Price: ${formatPrice(price)} each`,
            `Quantity: ${qty}`,
            shareUrl,
          ].join("\n"),
        );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/shop">Shop</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{product.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-14">
        {/* Gallery */}
        <div className="relative self-start md:sticky md:top-[calc(var(--site-header-height,4rem)+1.5rem)]">
          <ProductGallery images={productImages(product)} name={product.name} />
          {off ? (
            <span className="absolute top-4 left-4 bg-foreground px-3 py-1 text-xs tracking-widest text-cream uppercase">
              {off}% off
            </span>
          ) : null}
        </div>

        {/* Details */}
        <div>
          <h1 className="font-display text-3xl leading-tight md:text-4xl">{product.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StarRating rating={Number(product.rating ?? 0)} count={product.rating_count} />
            {product.rating_count ? <span className="text-sm text-muted-foreground">customer ratings</span> : null}
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-medium">{formatPrice(price)}</span>
            {compare ? (
              <span className="text-lg text-muted-foreground line-through">
                {formatPrice(compare)}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Inclusive of all taxes
          </p>

          <p className="mt-6 leading-relaxed text-muted-foreground">{product.description}</p>

          {/* Quantity + actions */}
          <div className="mt-8 flex items-stretch gap-3">
            <div className="flex items-center border border-input bg-card/85">
              <button
                className="px-3 py-2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm">{qty}</span>
              <button
                className="px-3 py-2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => q + 1)}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <Button
              size="lg"
              className="flex-1"
              disabled={product.stock <= 0}
              onClick={() => {
                addToBag();
                toast.success("Added to your bag");
              }}
            >
              {product.stock > 0 ? "Add to Cart" : "Out of stock"}
            </Button>
          </div>
          {product.stock > 0 ? (
            <Button
              size="lg"
              variant="outline"
              className="mt-3 w-full border-foreground bg-foreground text-cream hover:bg-foreground/90 hover:text-cream"
              onClick={() => {
                addToBag();
                navigate({ to: "/checkout" });
              }}
            >
              Buy It Now
            </Button>
          ) : null}

          <Button
            type="button"
            size="lg"
            variant="outline"
            className="mt-3 w-full gap-2"
            aria-pressed={wishlist.has(product.id)}
            onClick={() => {
              const saved = wishlist.has(product.id);
              wishlist.toggle(product.id);
              toast.success(saved ? "Removed from wishlist" : "Saved to wishlist");
            }}
          >
            <Heart className={`h-4 w-4 ${wishlist.has(product.id) ? "fill-primary text-primary" : ""}`} />
            {wishlist.has(product.id) ? "Saved to wishlist" : "Add to wishlist"}
          </Button>

          {waOrderUrl ? (
            <Button
              asChild
              size="lg"
              className="mt-3 w-full bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp/90"
            >
              <a href={waOrderUrl} target="_blank" rel="noreferrer">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.7.9-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3.1-.2 0-.4 0-.5l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9 2.6 1.1 2.6.8 3.1.7.5 0 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z" />
                </svg>
                Order on WhatsApp
              </a>
            </Button>
          ) : null}

          {/* Share */}
          <div className="mt-6 flex items-center gap-3 text-sm text-muted-foreground">
            <Share2 className="h-4 w-4" />
            <span>Share:</span>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Share on Facebook"
              className="transition-colors hover:text-foreground"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${product.name} ${shareUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Share on WhatsApp"
              className="transition-colors hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.7.9-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3.1-.2 0-.4 0-.5l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9 2.6 1.1 2.6.8 3.1.7.5 0 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z" />
              </svg>
            </a>
            <a
              href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(product.name)}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Share on X"
              className="transition-colors hover:text-foreground"
            >
              <Twitter className="h-4 w-4" />
            </a>
            <button
              onClick={copyLink}
              aria-label="Copy link"
              className="transition-colors hover:text-foreground"
            >
              {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
            </button>
          </div>

          {/* Trust points */}
          <ul className="mt-8 space-y-3 border-t border-border pt-6 text-sm">
            <li className="flex items-center gap-3">
              <Truck className="h-4 w-4 text-primary" />
              Free shipping on orders above {freeShipping}
            </li>
            <li className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-primary" />
              7-day easy returns
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Gold-plated, anti-tarnish finish
            </li>
          </ul>

          {/* Accordions */}
          <Accordion type="single" collapsible className="mt-6">
            <AccordionItem value="description">
              <AccordionTrigger>Product Details</AccordionTrigger>
              <AccordionContent className="leading-relaxed text-muted-foreground">
                {product.description}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger>Shipping &amp; Returns</AccordionTrigger>
              <AccordionContent className="leading-relaxed text-muted-foreground">
                Orders are dispatched within 2–3 business days. Free shipping across India on
                orders above {freeShipping}. Not happy with your piece? We offer 7-day easy returns —
                just reach out to us.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="care">
              <AccordionTrigger>Jewellery Care</AccordionTrigger>
              <AccordionContent className="leading-relaxed text-muted-foreground">
                Keep your jewellery away from water, perfume and chemicals. Wipe gently with a
                soft cloth after each wear and store in the pouch provided to keep the shine
                for years.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      {/* More similar */}
      {related && related.length > 0 ? (
        <section className="mt-20">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-2xl md:text-3xl">More Similar</h2>
            <Link to="/shop" className="text-sm underline underline-offset-4">
              View all jewellery
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
