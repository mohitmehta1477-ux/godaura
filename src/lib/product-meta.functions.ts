import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type ProductMeta = { name: string; description: string; image: string | null; price: number } | null;

/** Public product details for link previews (WhatsApp, Facebook, Google). Reads only visible products. */
export const getProductMeta = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<ProductMeta> => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return null;
    const { createClient } = await import("@supabase/supabase-js");
    const client = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const { data: row } = await client
      .from("products")
      .select("name,description,image_url,images,price")
      .eq("slug", data.slug)
      .eq("is_active", true)
      .maybeSingle();
    if (!row) return null;
    const photo = (row.images as string[] | null)?.[0] || row.image_url || "";
    return {
      name: row.name,
      description: (row.description || "").replace(/\s+/g, " ").trim().slice(0, 160),
      image: photo.startsWith("https://") ? photo : null,
      price: Number(row.price),
    };
  });
