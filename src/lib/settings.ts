import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type SettingKey =
  | "announcement"
  | "hero_image"
  | "hero_eyebrow"
  | "hero_title"
  | "hero_subtitle"
  | "usp_1"
  | "usp_2"
  | "usp_3"
  | "usp_4"
  | "offer_strip"
  | "reviews_title"
  | "reviews_subtitle"
  | "return_policy"
  | "exchange_policy"
  | "whatsapp_number"
  | "whatsapp_enabled"
  | "whatsapp_message"
  | "shipping_fee"
  | "free_shipping_threshold"
  | "logo_url"
  | "privacy_policy"
  | "terms_conditions"
  | "shipping_policy"
  | "festive_enabled"
  | "festive_eyebrow"
  | "festive_title"
  | "festive_subtitle"
  | "festive_code"
  | "festive_ends_at"
  | "festive_image"
  | "festive_button";

export const settingDefaults: Record<SettingKey, string> = {
  return_policy: "Return requests are reviewed by the store. Submit your request from your delivered order and check the store's response in order tracking.",
  exchange_policy: "Exchange requests are reviewed by the store, subject to availability. Include your preferred replacement in the request reason.",
  announcement: "Free shipping across India on orders above ₹1499",
  hero_image: "/images/hero.jpg",
  hero_eyebrow: "Tradition · Craft · You",
  hero_title: "More than jewellery, a feeling",
  hero_subtitle:
    "Hand-finished kundan, polki and pearl pieces crafted for brides, festivals and every quiet celebration in between.",
  usp_1: "Cash on delivery available",
  usp_2: "7-day easy returns",
  usp_3: "No login needed to order",
  usp_4: "Anti-tarnish gold finish",
  offer_strip: "Festive offer — extra 10% off on bridal sets with code AURA10",
  reviews_title: "Loved by 12,000+ customers",
  reviews_subtitle: "Real words from women who wear The Goddess Aura.",
  whatsapp_number: "",
  whatsapp_enabled: "true",
  whatsapp_message: "",
  shipping_fee: "99",
  free_shipping_threshold: "1499",
  logo_url: "",
  privacy_policy:
    "We collect only the details needed to deliver your order — your name, email, phone number and delivery address.\n\nWe use these details to process and ship your order, to contact you about it, and to handle returns or exchanges. We never sell your information.\n\nOnline payments are handled securely by our payment partner; we do not store your card or UPI details.\n\nTo update or delete your information, contact us using the details on our Contact page.",
  terms_conditions:
    "By placing an order on The Goddess Aura you agree to these terms.\n\nAll prices are in Indian Rupees and include applicable taxes. Product colours may vary slightly from photos because of lighting and screens.\n\nWe may cancel an order if a product is out of stock or the details look incorrect; any amount paid online will be refunded.\n\nReturns and exchanges follow our Return & Exchange policy.",
  shipping_policy:
    "We ship across India. Orders are packed and dispatched within 2–3 business days.\n\nDelivery usually takes 4–7 business days depending on your location. You will get courier tracking details once your order ships.\n\nShipping is free above the free-shipping amount shown at checkout; a small shipping fee applies below it.",
  festive_enabled: "true",
  festive_eyebrow: "Festive Sale",
  festive_title: "Shine this festive season",
  festive_subtitle: "Extra 10% off on everything — kundan, polki, temple and bridal pieces.",
  festive_code: "AURA10",
  festive_ends_at: "",
  festive_image: "",
  festive_button: "Shop the sale",
};

/** Turns an admin-entered amount into a number, falling back when it is blank or not a number. */
export function settingAmount(value: string | undefined, fallback: number) {
  const n = Number((value ?? "").trim());
  return (value ?? "").trim() !== "" && Number.isFinite(n) && n >= 0 ? n : fallback;
}


export function useSettings() {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("key,value");
      if (error) throw error;
      const map = { ...settingDefaults } as Record<string, string>;
      for (const row of data ?? []) {
        if (row.value) map[row.key] = row.value;
      }
      return map;
    },
    staleTime: 60_000,
  });

  const settings = data ?? (settingDefaults as Record<string, string>);
  return (key: SettingKey) => settings[key] ?? settingDefaults[key];
}
