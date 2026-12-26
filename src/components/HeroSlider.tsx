import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export type HeroSlide = {
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
};

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  const go = useCallback(
    (next: number) => setIndex(((next % count) + count) % count),
    [count],
  );

  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(t);
  }, [count]);

  if (count === 0) return null;

  return (
    <section className="relative overflow-hidden">
      {slides.map((s, i) => (
        <div
          key={s.image + i}
          className={`transition-opacity duration-1000 motion-reduce:transition-none ${
            i === index ? "relative opacity-100" : "absolute inset-0 opacity-0"
          }`}
          aria-hidden={i !== index}
          inert={i !== index}
        >
          <img
            src={s.image}
            alt={s.title}
            width={1920}
            height={1152}
            className="h-[460px] w-full object-cover object-center sm:aspect-auto sm:h-[72vh]"
          />
          <div className="absolute inset-0 flex items-end bg-gradient-to-t from-foreground/90 via-foreground/35 to-transparent sm:items-center sm:bg-gradient-to-r sm:from-foreground/80 sm:via-foreground/35 sm:to-transparent">
            <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:pb-0">
              <p className="eyebrow text-gold text-xs sm:text-sm">{s.eyebrow}</p>
              <h1 className="mt-2 max-w-xl font-display text-3xl leading-[1.15] text-cream sm:mt-4 sm:text-6xl">
                {s.title}
              </h1>
              <p className="mt-2 max-w-md text-sm text-cream/90 sm:mt-4 sm:text-base">{s.subtitle}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-4">
                <Button asChild size="lg" className="px-6 sm:px-8">
                  <Link to="/shop">Shop the collection</Link>
                </Button>
                <span className="hidden border border-cream/45 bg-foreground/30 px-4 py-2 text-xs tracking-[0.2em] text-cream uppercase sm:inline">
                  No login needed
                </span>
              </div>
            </div>
          </div>
        </div>
      ))}

      {count > 1 ? (
        <>
          <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-5">
            {slides.map((_, i) => (
              <Button variant="ghost" size="icon"
                key={i}
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-pressed={i === index}
                className="h-9 w-9 p-0 hover:bg-transparent"
              >
                <span className={`h-1.5 rounded-full transition-all ${i === index ? "w-8 bg-gold" : "w-3 bg-cream/60"}`} />
              </Button>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
