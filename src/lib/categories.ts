import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CategoryRow = { id: string; name: string; slug: string; parent_id: string | null };

export function primaryCategories(categories: CategoryRow[]) {
  return categories.filter((category) => !category.parent_id);
}

export function categoryIds(categories: CategoryRow[], id: string): string[] {
  return [id, ...categories.filter((category) => category.parent_id === id).map((category) => category.id)];
}

export function primaryCategoryId(categories: CategoryRow[], id: string): string {
  const category = categories.find((item) => item.id === id);
  return category?.parent_id ?? category?.id ?? "";
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id,name,slug,parent_id").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
}