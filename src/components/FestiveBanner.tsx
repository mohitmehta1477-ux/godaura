import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Copy, Sparkles } from "lucide-react";
import { toast } from "sonner";
import festiveDefault from "@/assets/festive-sale.jpg";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/lib/settings";

function timeLeft(endsAt: string, now: number) {
  const end = new Date(endsAt).getTime();
  if (!Number.isFinite(end)) return null;
  const ms = end - now;
  if (ms <= 0) return 0;
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return { d, h, m, s };
}

/** Owner-controlled festive sale banner for the home page (Admin → Festive Sale). */
export function FestiveBanner() {
  const setting = useSettings();
  const [now, setNow] = useState<number | null>(null);
  const endsAt = setting("festive_ends_at").trim();

  useEffect(() => {
    setNow(Date.now());
    if (!endsAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endsAt]);

  if (setting("festive_enabled") !== "true") return null;
  const left = endsAt && now !== null ? timeLeft(endsAt, now) : null;
  if (left === 0) return null; // sale over
  const code = setting("festive_code").trim();
  const image = setting("festive_image").trim() || festiveDefault;

  return (
    <section aria-label="Festive sale" className="mx-auto max-w-6xl px-4 pt-10 sm:pt-12">
      <div className="festive-banner relative isolate overflow-hidden border border-gold/40 text-cream shadow-elegant">
        <img
          src={image}
          alt=""
          width={1600}
          height={704}
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-right"
        />
        <div className="festive-banner-shade absolute inset-0 -z-10" />
        <div className="max-w-xl px-6 py-10 sm:px-10 sm:py-14">
          <p className="flex items-center gap-2 text-[0.7rem] tracking-[0.3em] text-gold uppercase">
            <Sparkles className="h-3.5 w-3.5" /> {setting("festive_eyebrow")}
          </p>
          <h2 className="mt-3 font-display text-3xl leading-tight sm:text-5xl">{setting("festive_title")}</h2>
          <p className="mt-3 text-sm text-cream/85 sm:text-base">{setting("festive_subtitle")}</p>

          {left ? (
            <div className="mt-5 flex gap-2" aria-label="Time left in the sale">
              {(
                [
                  ["Days", left.d],
                  ["Hrs", left.h],
                  ["Min", left.m],
                  ["Sec", left.s],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="min-w-14 border border-gold/40 bg-cream/10 px-2 py-1.5 text-center backdrop-blur-sm">
                  <p className="font-display text-xl tabular-nums sm:text-2xl">{String(value).padStart(2, "0")}</p>
                  <p className="text-[0.6rem] tracking-widest text-cream/70 uppercase">{label}</p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="bg-gold text-foreground hover:bg-gold/90">
              <Link to="/shop">{setting("festive_button") || "Shop the sale"}</Link>
            </Button>
            {code ? (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code);
                    toast.success(`Code ${code} copied — apply it at checkout`);
                  } catch {
                    toast.message(`Use code ${code} at checkout`);
                  }
                }}
                className="flex items-center gap-2 border border-dashed border-gold px-4 py-2.5 text-sm tracking-widest uppercase hover:bg-cream/10"
              >
                Code: <b className="text-gold">{code}</b> <Copy className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
