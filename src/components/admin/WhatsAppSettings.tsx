import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { isUsableWhatsAppNumber, whatsappChatUrl } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const KEYS = ["whatsapp_number", "whatsapp_enabled", "whatsapp_message"] as const;

const SAMPLE =
  "Kundan Pearl Drop Earrings — ₹1,899\nQuantity: 1\nhttps://your-store/product/kundan-pearl-drop-earrings";

export function WhatsAppSettings() {
  const qc = useQueryClient();
  const [v, setV] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-whatsapp-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("key,value")
        .in("key", [...KEYS]);
      if (error) throw error;
      const m: Record<string, string> = { whatsapp_enabled: "true" };
      for (const r of data ?? []) m[r.key] = r.value;
      return m;
    },
  });

  useEffect(() => {
    if (data) setV(data);
  }, [data]);

  const set = (k: string, val: string) => setV((x) => ({ ...x, [k]: val }));

  async function save() {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const rows = KEYS.map((key) => ({ key, value: (v[key] ?? "").trim(), updated_at: now }));
      const { error } = await supabase.from("site_settings").upsert(rows);
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ["site-settings"] });
      qc.invalidateQueries({ queryKey: ["admin-whatsapp-settings"] });
      toast.success("WhatsApp settings saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  const number = v["whatsapp_number"] ?? "";
  const enabled = v["whatsapp_enabled"] !== "false";
  const opening = (v["whatsapp_message"] ?? "").trim();
  const preview = whatsappChatUrl(number, opening ? `${opening}\n\n${SAMPLE}` : SAMPLE);

  return (
    <div className="max-w-xl space-y-6">
      <section className="space-y-4">
        <h2 className="font-display text-2xl">Order on WhatsApp</h2>
        <p className="text-sm text-muted-foreground">
          Shoppers see an "Order on WhatsApp" button on every product page. Their message already
          contains the product name, price, quantity and the product link — you just reply and take
          the order.
        </p>

        <div className="flex items-center justify-between border border-border p-4">
          <div>
            <p className="font-medium">Show the button on product pages</p>
            <p className="text-xs text-muted-foreground">
              Needs a valid number below, or the button stays hidden.
            </p>
          </div>
          <Switch checked={enabled} onCheckedChange={(c) => set("whatsapp_enabled", String(c))} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="whatsapp_number">WhatsApp number (with country code)</Label>
          <Input
            id="whatsapp_number"
            value={number}
            onChange={(e) => set("whatsapp_number", e.target.value)}
            placeholder="+91 98765 432100"
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">
            Example: +91 98765 432100 or 919876543210. Spaces and dashes are fine.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="whatsapp_message">Opening line the shopper sends (optional)</Label>
          <Textarea
            id="whatsapp_message"
            rows={3}
            value={v["whatsapp_message"] ?? ""}
            onChange={(e) => set("whatsapp_message", e.target.value)}
            placeholder="Hi The Goddess Aura! I'd like to order this piece."
          />
          <p className="text-xs text-muted-foreground">
            Left blank, we use a friendly default line.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </Button>
        {preview ? (
          <a href={preview} target="_blank" rel="noreferrer">
            <Button variant="outline" type="button">
              Test the chat
            </Button>
          </a>
        ) : null}
      </div>

      <p className="text-sm">
        {enabled && isUsableWhatsAppNumber(number) ? (
          <span className="text-primary">Live — the button is showing on product pages.</span>
        ) : enabled ? (
          <span className="text-muted-foreground">
            Add a valid number and save to switch the button on.
          </span>
        ) : (
          <span className="text-muted-foreground">
            The button is switched off. Turn it on above to show it.
          </span>
        )}
      </p>
    </div>
  );
}
