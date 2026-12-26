import { createFileRoute, Link } from "@tanstack/react-router";
import { Gem, HeartHandshake, Leaf, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Our Story — The Goddess Aura" },
      {
        name: "description",
        content:
          "The Goddess Aura is a handcrafted artificial jewellery label creating kundan, polki and pearl pieces with Indian artisans — precious-looking jewellery made to be worn every day.",
      },
      { property: "og:title", content: "Our Story — The Goddess Aura" },
      {
        property: "og:description",
        content:
          "Handcrafted kundan, polki and pearl jewellery made with Indian artisans — heirloom looks, everyday prices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const values = [
  {
    icon: Gem,
    title: "Handcrafted, always",
    text: "Every piece is hand-set stone by stone by artisan clusters across India — no mass production, no shortcuts.",
  },
  {
    icon: ShieldCheck,
    title: "Anti-tarnish finish",
    text: "A protective coat over the gold plating keeps the shine alive through festivals, weddings and daily wear.",
  },
  {
    icon: Leaf,
    title: "Skin-friendly",
    text: "Lead-safe, nickel-safe materials that feel comfortable from morning functions to late-night celebrations.",
  },
  {
    icon: HeartHandshake,
    title: "Small batches",
    text: "We keep collections considered and limited, so your favourite piece stays special — and restocks stay fresh.",
  },
];

const steps = [
  {
    num: "01",
    title: "Inspired by tradition",
    text: "Designs begin with India's rich jewellery heritage — temple work, kundan, meenakari and polki — reimagined for today.",
  },
  {
    num: "02",
    title: "Made by artisans",
    text: "Skilled karigars hand-set each stone and finish every piece in gold plating, one at a time.",
  },
  {
    num: "03",
    title: "Checked with care",
    text: "Each piece passes a quality check for finish, plating and comfort before it is packed for you.",
  },
  {
    num: "04",
    title: "Delivered with love",
    text: "Wrapped securely and shipped across India, ready to wear straight out of the box.",
  },
];

function About() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-border bg-secondary/40">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
          <div>
            <p className="eyebrow">Our story</p>
            <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">
              Made by hand,
              <br />
              worn with feeling
            </h1>
            <div className="gold-rule mt-6" />
            <p className="mt-6 leading-relaxed text-muted-foreground">
              The Goddess Aura began with a simple belief — heirloom-looking jewellery should not be
              reserved for one day in a lifetime. Every woman deserves to feel that same sparkle at a
              family dinner, a festive morning or an ordinary Tuesday.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/shop">Shop the collection</Link>
              </Button>
              <Button asChild variant="outline" className="border-input bg-card/90">
                <Link to="/contact">Talk to us</Link>
              </Button>
            </div>
          </div>
          <div className="relative">
            <img
              src="/images/hero.jpg"
              alt="The Goddess Aura handcrafted jewellery"
              className="aspect-[4/5] w-full rounded-lg object-cover object-[25%_center] shadow-md"
            />
            <div className="absolute -bottom-5 -left-5 hidden rounded-lg border border-input bg-card px-6 py-4 shadow-md sm:block">
              <p className="font-display text-2xl text-primary">100%</p>
              <p className="text-xs tracking-[0.15em] uppercase text-muted-foreground">Handcrafted</p>
            </div>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="eyebrow">Why we exist</p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Jewellery for real life</h2>
        <div className="gold-rule mx-auto mt-4" />
        <div className="mt-8 space-y-5 leading-relaxed text-muted-foreground">
          <p>
            Fine jewellery is beautiful — but it often lives in a locker, worn once a year and
            worried over the rest. We wanted pieces with the same grandeur that could actually be
            worn: to offices, college fests, sangeets and Sunday brunches, without a second thought.
          </p>
          <p>
            So we partnered with artisan clusters across India to create kundan, polki, meenakari and
            pearl jewellery that looks precious but is priced for everyday joy. Each piece is
            hand-set and finished in gold plating with an anti-tarnish coat, so the shine lasts
            through festivals, weddings and everyday evenings alike.
          </p>
          <p>
            We keep our collections small and considered — new drops arrive every season, and bridal
            sets can be customised on request. Because jewellery is not just an accessory; it is how
            you carry a little celebration with you.
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <div className="text-center">
            <p className="eyebrow">What we promise</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">The Goddess Aura promise</h2>
            <div className="gold-rule mx-auto mt-4" />
          </div>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <div key={v.title} className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-input bg-card">
                  <v.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="mt-4 font-display text-lg">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="text-center">
          <p className="eyebrow">From sketch to sparkle</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">How every piece is made</h2>
          <div className="gold-rule mx-auto mt-4" />
        </div>
        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.num} className="relative border-t border-border pt-6">
              <span className="font-display text-3xl text-primary/40">{s.num}</span>
              <h3 className="mt-3 font-display text-lg">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quote */}
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-3xl px-4 py-14 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-primary" />
          <blockquote className="mt-4 font-display text-2xl leading-relaxed sm:text-3xl">
            "Jewellery is not just an accessory — it is how you carry a little celebration with you."
          </blockquote>
          <p className="mt-4 text-sm tracking-[0.15em] uppercase text-muted-foreground">
            Team The Goddess Aura
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="eyebrow">Ready when you are</p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Find your sparkle</h2>
        <div className="gold-rule mx-auto mt-4" />
        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-muted-foreground">
          Explore handcrafted necklaces, earrings, bangles and bridal sets — and wear something
          beautiful, today.
        </p>
        <div className="mt-8">
          <Button asChild size="lg">
            <Link to="/shop">Browse jewellery</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
