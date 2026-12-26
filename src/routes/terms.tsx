import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/PolicyPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Terms & Conditions — The Goddess Aura" },
      { name: "description", content: "Terms for shopping and ordering jewellery from The Goddess Aura." },
      { property: "og:title", content: "Terms & Conditions — The Goddess Aura" },
      { property: "og:description", content: "Terms for shopping with The Goddess Aura." },
    ],
  }),
  component: () => <PolicyPage title="Terms & Conditions" settingKey="terms_conditions" />,
});
