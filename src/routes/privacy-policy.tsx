import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/PolicyPage";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Privacy Policy — The Goddess Aura" },
      { name: "description", content: "How The Goddess Aura collects, uses and protects your personal details." },
      { property: "og:title", content: "Privacy Policy — The Goddess Aura" },
      { property: "og:description", content: "How we handle your personal details." },
    ],
  }),
  component: () => <PolicyPage title="Privacy Policy" settingKey="privacy_policy" />,
});
