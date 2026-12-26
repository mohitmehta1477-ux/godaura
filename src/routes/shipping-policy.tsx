import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/PolicyPage";

export const Route = createFileRoute("/shipping-policy")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Shipping Policy — The Goddess Aura" },
      { name: "description", content: "Dispatch times, delivery and shipping charges for The Goddess Aura orders." },
      { property: "og:title", content: "Shipping Policy — The Goddess Aura" },
      { property: "og:description", content: "Dispatch, delivery and shipping charges." },
    ],
  }),
  component: () => <PolicyPage title="Shipping Policy" settingKey="shipping_policy" />,
});
