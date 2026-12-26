import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gem, RotateCcw, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard, type ProductRow } from "@/components/ProductCard";
import { useSettings } from "@/lib/settings";
import { Testimonials } from "@/components/Testimonials";
import { FestiveBanner } from "@/components/FestiveBanner";
import { HeroSlider, type HeroSlide } from "@/components/HeroSlider";
import { buildHeroSlides, useHeroSlides } from "@/lib/hero-slides";
import { categoryIds, primaryCategories, useCategories } from "@/lib/categories";

import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "The Goddess Aura — Handcrafted Artificial Jewellery Online" },
      {
        name: "description",
        content:
          "Kundan chokers, antique jhumkas, meenakari bangles and bridal sets. Handcrafted artificial jewellery delivered across India — order without login.",
      },
      { property: "og:title", content: "The Goddess Aura — Handcrafted Artificial Jewellery" },
      {
        property: "og:description",
        content: "Kundan, polki and pearl jewellery for everyday grace and wedding-day glamour.",
      },
    ],
  }),
  component: Home,
});


function Home() {
  const setting = useSettings();
  const { data: categoryRows = [] } = useCategories();
  const { data: collectionProducts = [] } = useQuery({
    queryKey: ["products", "collection-thumbnails"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("category_id,image_url").eq("is_active", true).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const categories = primaryCategories(categoryRows).map((category) => {
    const ids = categoryIds(categoryRows, category.id);
    return { slug: category.slug, label: category.name, image: collectionProducts.find((product) => product.category_id && ids.includes(product.category_id))?.image_url };
  });
  const { data: featured = [] } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,slug,price,compare_at_price,image_url,stock,rating,rating_count")
        .eq("is_active", true)
        .eq("is_featured", true)
        .limit(8);
      if (error) throw error;
      return (data ?? []) as ProductRow[];
    },
  });

  const heroRows = useHeroSlides();

  const slides: HeroSlide[] = buildHeroSlides(heroRows, {
    image: setting("hero_image"),
    eyebrow: setting("hero_eyebrow"),
    title: setting("hero_title"),
    subtitle: setting("hero_subtitle"),
  });

  return (
    <div>
      <HeroSlider slides={slides} />

      <section className="border-b border-border bg-secondary/50">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-5 px-4 py-8 sm:grid-cols-4">
          {(["usp_1", "usp_2", "usp_3", "usp_4"] as const).map((k, i) => {
            const Icon = [Truck, RotateCcw, ShieldCheck, Sparkles][i] ?? Sparkles;
            return (
              <div key={k} className="flex flex-col items-center gap-2 text-center">
                <Icon className="h-5 w-5 text-primary" />
                <span className="text-[0.65rem] leading-snug tracking-[0.15em] uppercase">
                  {setting(k)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {setting("offer_strip") ? (
        <div className="overflow-hidden bg-gold/15 py-3">
          <div className="animate-marquee flex w-max gap-16 text-sm font-medium whitespace-nowrap">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i}>{setting("offer_strip")}</span>
            ))}
          </div>
        </div>
      ) : null}

      <FestiveBanner />

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="text-center">
          <p className="eyebrow">Browse by</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">Our collections</h2>
          <div className="gold-rule mx-auto mt-4" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.slug}
              to="/category/$slug"
              params={{ slug: c.slug }}
              className="group text-center"
            >
              <div className="overflow-hidden rounded-full">
                {c.image ? <img
                  src={c.image}
                  alt={c.label}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-110"
                /> : <div className="flex aspect-square w-full items-center justify-center bg-secondary"><Gem className="h-10 w-10 text-primary" /></div>}
              </div>
              <p className="mt-4 text-sm tracking-[0.2em] uppercase">{c.label}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="text-center">
          <p className="eyebrow">Loved by our customers</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">Bestsellers</h2>
          <div className="gold-rule mx-auto mt-4" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-8 md:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <div className="mt-8 text-center">
          <Button asChild variant="outline" size="lg">
            <Link to="/shop">View all jewellery</Link>
          </Button>
        </div>
      </section>

      <section className="border-y border-border bg-secondary/50">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
          {[
            { t: "Handcrafted", d: "Every piece finished by artisan hands in India.", Icon: Gem },
            { t: "Anti-tarnish", d: "Gold-plated finish made to stay bright for years.", Icon: ShieldCheck },
            { t: "Easy returns", d: "7-day hassle-free returns on all orders.", Icon: RotateCcw },
          ].map((f) => (
            <div
              key={f.t}
              className="flex items-start gap-4 border border-border/60 bg-background p-5 sm:flex-col sm:items-center sm:text-center"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <f.Icon className="h-5 w-5 text-primary" />
              </span>
              <div>
                <h3 className="font-display text-xl">{f.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Testimonials />

    </div>
  );
}
