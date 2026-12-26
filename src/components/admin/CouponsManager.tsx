import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Form = {
  code: string;
  description: string;
  kind: "percent" | "flat";
  value: string;
  min_order: string;
  max_discount: string;
  usage_limit: string;
  expires_at: string;
};
const empty: Form = { code: "", description: "", kind: "percent", value: "", min_order: "0", max_discount: "", usage_limit: "", expires_at: "" };

export function CouponsManager() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form>(empty);
  const { data: coupons = [] } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    qc.invalidateQueries({ queryKey: ["order-quote"] });
  };

  const create = useMutation({
    mutationFn: async (f: Form) => {
      const code = f.code.trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new Error("Code must be 3–30 letters or numbers (no spaces)");
      const value = Number(f.value);
      if (!(value > 0) || (f.kind === "percent" && value > 100)) throw new Error(f.kind === "percent" ? "Percent must be between 1 and 100" : "Enter the rupee discount");
      const { error } = await supabase.from("coupons").insert({
        code,
        description: f.description.trim(),
        kind: f.kind,
        value,
        min_order: Number(f.min_order || 0),
        max_discount: f.max_discount ? Number(f.max_discount) : null,
        usage_limit: f.usage_limit ? Number(f.usage_limit) : null,
        expires_at: f.expires_at ? new Date(f.expires_at).toISOString() : null,
      });
      if (error) throw new Error(error.code === "23505" ? "A coupon with this code already exists" : error.message);
    },
    onSuccess: () => {
      toast.success("Coupon created");
      setForm(empty);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("coupons").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("coupons").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Coupon deleted");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <form
        className="h-fit space-y-4 border border-border bg-card p-6"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate(form);
        }}
      >
        <h2 className="font-display text-2xl">New coupon</h2>
        <div className="space-y-2">
          <Label htmlFor="c-code">Code</Label>
          <Input id="c-code" required placeholder="DIWALI20" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, "") })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="c-desc">Note (for you)</Label>
          <Input id="c-desc" placeholder="Diwali sale" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="c-kind">Discount type</Label>
            <select
              id="c-kind"
              className="h-9 w-full border border-input bg-transparent px-3 text-sm"
              value={form.kind}
              onChange={(e) => setForm({ ...form, kind: e.target.value as Form["kind"] })}
            >
              <option value="percent">Percent off (%)</option>
              <option value="flat">Flat ₹ off</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-value">{form.kind === "percent" ? "Percent" : "Amount (₹)"}</Label>
            <Input id="c-value" type="number" min={1} max={form.kind === "percent" ? 100 : undefined} required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="c-min">Minimum order (₹)</Label>
            <Input id="c-min" type="number" min={0} value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-max">Max discount (₹, optional)</Label>
            <Input id="c-max" type="number" min={1} value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: e.target.value })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="c-limit">Total uses (optional)</Label>
            <Input id="c-limit" type="number" min={1} value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-exp">Expires (optional)</Label>
            <Input id="c-exp" type="datetime-local" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          </div>
        </div>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? "Creating…" : "Create coupon"}
        </Button>
      </form>

      <div className="space-y-3">
        {coupons.length === 0 ? <p className="text-sm text-muted-foreground">No coupons yet.</p> : null}
        {coupons.map((c) => {
          const expired = c.expires_at ? new Date(c.expires_at) < new Date() : false;
          const usedUp = c.usage_limit !== null && c.used_count >= c.usage_limit;
          return (
            <div key={c.id} className="flex flex-wrap items-center gap-4 border border-border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-lg tracking-wider">{c.code}</p>
                <p className="text-sm">
                  {c.kind === "percent" ? `${Number(c.value)}% off` : `${formatPrice(Number(c.value))} off`}
                  {Number(c.min_order) > 0 ? ` · min ${formatPrice(Number(c.min_order))}` : ""}
                  {c.max_discount ? ` · up to ${formatPrice(Number(c.max_discount))}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  Used {c.used_count}
                  {c.usage_limit ? ` / ${c.usage_limit}` : ""} times
                  {c.expires_at ? ` · ${expired ? "expired" : "ends"} ${new Date(c.expires_at).toLocaleString("en-IN")}` : ""}
                  {c.description ? ` · ${c.description}` : ""}
                </p>
                <p className={`mt-1 text-xs font-medium ${c.is_active && !expired && !usedUp ? "text-primary" : "text-destructive"}`}>
                  {!c.is_active ? "Paused" : expired ? "Expired" : usedUp ? "Fully used" : "Active"}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => toggle.mutate({ id: c.id, is_active: !c.is_active })}>
                {c.is_active ? "Pause" : "Activate"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (confirm(`Delete coupon ${c.code}?`)) remove.mutate(c.id);
                }}
              >
                Delete
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
