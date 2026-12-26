import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={
            n <= rating ? "h-4 w-4 fill-[var(--gold)] text-[var(--gold)]" : "h-4 w-4 text-muted-foreground"
          }
        />
      ))}
    </div>
  );
}

export function Testimonials() {
  const setting = useSettings();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customer_name: "", location: "", rating: 5, message: "" });

  const { data: reviews = [] } = useQuery({
    queryKey: ["testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("id,customer_name,location,rating,message")
        .eq("is_published", true)
        .order("sort_order")
        .limit(9);
      if (error) throw error;
      return data ?? [];
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("testimonials").insert({
        customer_name: form.customer_name,
        location: form.location,
        rating: form.rating,
        message: form.message,
        is_published: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Thank you! Your review will appear after approval.");
      setForm({ customer_name: "", location: "", rating: 5, message: "" });
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["testimonials"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="text-center">
        <p className="eyebrow">Customer love</p>
        <h2 className="mt-3 font-display text-4xl">{setting("reviews_title")}</h2>
        <p className="mt-3 text-sm text-muted-foreground">{setting("reviews_subtitle")}</p>
        <div className="gold-rule mx-auto mt-5 max-w-[120px]" />
      </div>

      {reviews.length > 0 ? (
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {reviews.map((r) => (
            <figure key={r.id} className="border border-border bg-card p-7">
              <Stars rating={r.rating} />
              <blockquote className="mt-4 text-sm leading-relaxed text-muted-foreground">
                “{r.message}”
              </blockquote>
              <figcaption className="mt-5 text-sm">
                <span className="font-medium">{r.customer_name}</span>
                {r.location ? (
                  <span className="text-muted-foreground"> · {r.location}</span>
                ) : null}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : null}

      <div className="mt-10 text-center">
        <Button variant="outline" onClick={() => setOpen((v) => !v)}>
          {open ? "Close" : "Write a review"}
        </Button>
      </div>

      {open ? (
        <form
          className="mx-auto mt-8 max-w-xl space-y-4 border border-border bg-card p-7"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.customer_name.trim() || !form.message.trim()) {
              toast.error("Please add your name and review");
              return;
            }
            submit.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rev-name">Your name</Label>
              <Input
                id="rev-name"
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rev-city">City</Label>
              <Input
                id="rev-city"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Rating</Label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} star`}
                  onClick={() => setForm({ ...form, rating: n })}
                >
                  <Star
                    className={
                      n <= form.rating
                        ? "h-6 w-6 fill-[var(--gold)] text-[var(--gold)]"
                        : "h-6 w-6 text-muted-foreground"
                    }
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rev-msg">Your review</Label>
            <Textarea
              id="rev-msg"
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            No login needed — reviews go live once our team approves them.
          </p>
          <Button type="submit" disabled={submit.isPending}>
            Submit review
          </Button>
        </form>
      ) : null}
    </section>
  );
}
