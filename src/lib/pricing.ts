import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const quoteSchema = z.object({
  subtotal: z.number(),
  discount: z.number(),
  shipping_fee: z.number(),
  total: z.number(),
  coupon_code: z.string(),
  coupon_error: z.string(),
  free_shipping_threshold: z.number(),
});
export type OrderQuote = z.infer<typeof quoteSchema>;

/** Prices, shipping and coupon discount worked out by the store's database — the same rules checkout charges. */
export function useOrderQuote(items: { id: string; quantity: number }[], coupon = "") {
  const cart = items.map((i) => ({ product_id: i.id, quantity: i.quantity }));
  return useQuery({
    queryKey: ["order-quote", cart, coupon.trim().toUpperCase()],
    enabled: cart.length > 0,
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("quote_order", { cart, coupon: coupon.trim() });
      if (error) throw new Error(error.message);
      return quoteSchema.parse(data);
    },
  });
}

/** How much more the shopper must add for free shipping (0 when already free). */
export function amountForFreeShipping(subtotalAfterDiscount: number, threshold: number) {
  return threshold > 0 && subtotalAfterDiscount < threshold ? threshold - subtotalAfterDiscount : 0;
}
