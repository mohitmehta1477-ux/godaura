import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Contact Us — The Goddess Aura" },
      {
        name: "description",
        content: "Questions about an order or a custom bridal set? Reach the The Goddess Aura team.",
      },
      { property: "og:title", content: "Contact Us — The Goddess Aura" },
      { property: "og:description", content: "Reach the The Goddess Aura team for orders and custom sets." },
    ],
  }),
  component: Contact,
});

function Contact() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <p className="eyebrow">Say hello</p>
      <h1 className="mt-2 font-display text-5xl">Contact us</h1>
      <div className="gold-rule mx-auto mt-6" />
      <div className="mt-10 space-y-4 text-muted-foreground">
        <p>Email: care@thegoddessaura.com</p>
        <p>WhatsApp: +91 00000 00000</p>
        <p>Mon – Sat, 10am – 7pm IST</p>
      </div>
      <p className="mt-10 text-sm text-muted-foreground">
        These are placeholder details — share your real email, phone and address and I'll put
        them here.
      </p>
    </div>
  );
}
