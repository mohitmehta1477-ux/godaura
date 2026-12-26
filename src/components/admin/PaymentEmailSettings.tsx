import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { sendTestEmail } from "@/lib/store.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const PUBLIC_KEYS = ["cod_enabled", "razorpay_enabled", "razorpay_key_id"] as const;
const PRIVATE_KEYS = ["razorpay_key_secret", "smtp_host", "smtp_port", "smtp_user", "smtp_pass", "smtp_from", "smtp_admin_email"] as const;

export function PaymentEmailSettings() {
  const qc = useQueryClient();
  const testFn = useServerFn(sendTestEmail);
  const [v, setV] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [testTo, setTestTo] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-pay-email-settings"],
    queryFn: async () => {
      const [a, b] = await Promise.all([
        supabase.from("site_settings").select("key,value").in("key", [...PUBLIC_KEYS]),
        supabase.from("private_settings").select("key,value"),
      ]);
      if (a.error) throw a.error;
      if (b.error) throw b.error;
      const m: Record<string, string> = { cod_enabled: "true", razorpay_enabled: "false", smtp_port: "465" };
      for (const r of [...(a.data ?? []), ...(b.data ?? [])]) m[r.key] = r.value;
      return m;
    },
  });
  useEffect(() => { if (data) setV(data); }, [data]);

  const set = (k: string, val: string) => setV((x) => ({ ...x, [k]: val }));

  async function save() {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const pub = PUBLIC_KEYS.map((key) => ({ key, value: (v[key] ?? "").trim(), updated_at: now }));
      const priv = PRIVATE_KEYS.map((key) => ({ key, value: (v[key] ?? "").trim(), updated_at: now }));
      const [a, b] = await Promise.all([
        supabase.from("site_settings").upsert(pub),
        supabase.from("private_settings").upsert(priv),
      ]);
      if (a.error) throw a.error;
      if (b.error) throw b.error;
      qc.invalidateQueries({ queryKey: ["site-settings"] });
      qc.invalidateQueries({ queryKey: ["admin-pay-email-settings"] });
      toast.success("Settings saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    const r = await testFn({ data: { to: testTo } });
    if (r.ok) toast.success("Test email sent — check your inbox");
    else toast.error(r.error);
  }

  const field = (k: string, label: string, type = "text", placeholder = "") => (
    <div className="space-y-2" key={k}>
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} type={type} placeholder={placeholder} value={v[k] ?? ""} onChange={(e) => set(k, e.target.value)} autoComplete="off" />
    </div>
  );

  return (
    <div className="max-w-xl space-y-10">
      <section className="space-y-4">
        <h2 className="font-display text-2xl">Payment methods</h2>
        <div className="flex items-center justify-between border border-border p-4">
          <div><p className="font-medium">Cash on delivery</p><p className="text-xs text-muted-foreground">Customers pay when the order arrives.</p></div>
          <Switch checked={v["cod_enabled"] === "true"} onCheckedChange={(c) => set("cod_enabled", String(c))} />
        </div>
        <div className="space-y-4 border border-border p-4">
          <div className="flex items-center justify-between">
            <div><p className="font-medium">Razorpay (UPI, cards, netbanking)</p><p className="text-xs text-muted-foreground">Get keys from Razorpay Dashboard → Account & Settings → API Keys.</p></div>
            <Switch checked={v["razorpay_enabled"] === "true"} onCheckedChange={(c) => set("razorpay_enabled", String(c))} />
          </div>
          {field("razorpay_key_id", "Key ID", "text", "rzp_live_...")}
          {field("razorpay_key_secret", "Key Secret", "password")}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl">Email (SMTP)</h2>
        <p className="text-xs text-muted-foreground">Order confirmation emails are sent to customers with these settings. For Gmail use host smtp.gmail.com, port 465 and an App Password.</p>
        {field("smtp_host", "SMTP host", "text", "smtp.gmail.com")}
        {field("smtp_port", "Port", "number", "465")}
        {field("smtp_user", "Username / email")}
        {field("smtp_pass", "Password", "password")}
        {field("smtp_from", "From (e.g. Store Name <you@domain.com>)")}
        {field("smtp_admin_email", "Send me a copy of every order at (optional)", "email")}
      </section>

      <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save settings"}</Button>

      <section className="space-y-2 border-t border-border pt-6">
        <Label htmlFor="test-to">Send a test email (save first)</Label>
        <div className="flex gap-2">
          <Input id="test-to" type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" />
          <Button variant="outline" onClick={test} disabled={!testTo}>Send test</Button>
        </div>
      </section>
    </div>
  );
}
