import { describe, expect, it } from "vitest";
import { buildHeroSlides, type HeroSlideRow } from "@/lib/hero-slides";

const row = (id: string, title: string, image: string): HeroSlideRow => ({
  id,
  image_url: image,
  eyebrow: `Eyebrow ${title}`,
  title,
  subtitle: `Text for ${title}`,
  sort_order: 1,
  is_active: true,
});

const fallback = {
  image: "/images/hero.jpg",
  eyebrow: "Tradition · Craft · You",
  title: "More than jewellery, a feeling",
  subtitle: "Hand-finished kundan, polki and pearl pieces.",
};

describe("home page banner slides", () => {
  it("shows every slide the owner saved, in order", () => {
    const slides = buildHeroSlides([row("a", "Bridal collection", "/images/hero-bridal.jpg"), row("b", "New arrivals", "/images/hero-bangles.jpg")], fallback);

    expect(slides).toHaveLength(2);
    expect(slides[0]).toEqual({
      image: "/images/hero-bridal.jpg",
      eyebrow: "Eyebrow Bridal collection",
      title: "Bridal collection",
      subtitle: "Text for Bridal collection",
    });
    expect(slides[1]?.image).toBe("/images/hero-bangles.jpg");
  });

  it("shows the single settings banner when no slide is saved", () => {
    expect(buildHeroSlides([], fallback)).toEqual([fallback]);
  });
});
