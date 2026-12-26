import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type HeroSlideRow = {
  id: string;
  image_url: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  sort_order: number;
  is_active: boolean;
};

export type HeroSlideData = {
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
};

/**
 * The home page banner shows whatever slides the owner keeps in the admin panel.
 * With no slide saved there, it still shows the one banner from the store settings.
 */
export function buildHeroSlides(rows: HeroSlideRow[], fallback: HeroSlideData): HeroSlideData[] {
  if (rows.length === 0) return [fallback];
  return rows.map((row) => ({
    image: row.image_url,
    eyebrow: row.eyebrow,
    title: row.title,
    subtitle: row.subtitle,
  }));
}

/** Slides shown in the home page banner, in the order the owner set in the admin panel. */
export function useHeroSlides() {
  const { data } = useQuery({
    queryKey: ["hero-slides"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hero_slides")
        .select("id,image_url,eyebrow,title,subtitle,sort_order,is_active")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as HeroSlideRow[];
    },
    staleTime: 60_000,
  });

  return data ?? [];
}
