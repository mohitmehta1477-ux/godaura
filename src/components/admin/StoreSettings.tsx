import { useRef, useState } from "react";
import { ImagePlus, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import defaultLogo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { logoFileToDataUrl } from "@/lib/branding";
import { SettingsForm, useAdminSettings, useSaveSettings } from "@/components/admin/SettingsForm";

function LogoSettings() {
  const { data: saved } = useAdminSettings();
  const save = useSaveSettings();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const current = saved?.["logo_url"]?.trim() || "";

  const store = (value: string, message: string) =>
    save.mutate(
      { logo_url: value },
      {
        onSuccess: () => toast.success(message),
        onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save the logo"),
      },
    );

  return (
    <div className="space-y-4 border border-border bg-card p-6">
      <div>
        <h2 className="font-display text-2xl">Store logo</h2>
        <p className="mt-1 text-sm text-muted-foreground">Shown in the shop header, footer and this admin panel.</p>
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex h-24 w-24 items-center justify-center border border-border bg-background p-2">
          <img src={current || defaultLogo} alt="Current store logo" className="max-h-full max-w-full object-contain" />
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            aria-label="Choose a new logo"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              try {
                store(await logoFileToDataUrl(file), "Logo updated");
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Could not use this logo");
              } finally {
                setBusy(false);
              }
            }}
          />
          <Button type="button" variant="outline" disabled={busy || save.isPending} onClick={() => inputRef.current?.click()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            Upload new logo
          </Button>
          {current ? (
            <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => store("", "Original logo restored")}>
              <RotateCcw className="h-4 w-4" /> Use original logo
            </Button>
          ) : null}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        PNG with a transparent background looks best. Large images are shrunk automatically.
      </p>
      <div className="flex gap-2">
        <Input placeholder="Or paste a logo link (https://…)" value={link} onChange={(e) => setLink(e.target.value)} />
        <Button
          type="button"
          variant="ghost"
          disabled={!/^https:\/\/\S+$/.test(link.trim()) || save.isPending}
          onClick={() => {
            store(link.trim(), "Logo updated");
            setLink("");
          }}
        >
          Use link
        </Button>
      </div>
    </div>
  );
}

export function StoreSettings() {
  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <div className="space-y-8">
        <LogoSettings />
        <SettingsForm
          title="Shipping charges"
          description="Orders at or above the free-shipping amount ship free; smaller orders pay the shipping fee. Checkout uses these numbers."
          fields={[
            { key: "shipping_fee", label: "Shipping fee (₹)", type: "number" },
            { key: "free_shipping_threshold", label: "Free shipping on orders from (₹)", type: "number", hint: "Set to 0 to make every order ship free." },
          ]}
          validate={(v) =>
            [v["shipping_fee"], v["free_shipping_threshold"]].every((x) => /^\d{1,7}(\.\d{1,2})?$/.test((x ?? "").trim()))
              ? null
              : "Enter whole rupee amounts, e.g. 99 and 1499"
          }
        />
      </div>
      <SettingsForm
        title="Store pages"
        description="Text for the Privacy Policy, Terms & Conditions and Shipping Policy pages. Leave a blank line between paragraphs."
        fields={[
          { key: "privacy_policy", label: "Privacy Policy", type: "textarea", rows: 8 },
          { key: "terms_conditions", label: "Terms & Conditions", type: "textarea", rows: 8 },
          { key: "shipping_policy", label: "Shipping Policy", type: "textarea", rows: 8 },
        ]}
        saveLabel="Save pages"
      />
    </div>
  );
}

export function FestiveSettings() {
  return (
    <div className="max-w-2xl">
      <SettingsForm
        title="Festive sale banner"
        description="A big banner on the home page. Add an end time to show a countdown — the banner hides itself when the sale ends."
        fields={[
          { key: "festive_enabled", label: "Show the festive banner on the home page", type: "toggle" },
          { key: "festive_eyebrow", label: "Small heading", hint: "e.g. Diwali Sale" },
          { key: "festive_title", label: "Main heading" },
          { key: "festive_subtitle", label: "Offer details", type: "textarea", rows: 3 },
          { key: "festive_code", label: "Coupon code to show", hint: "Create the same code in Coupons so it works at checkout." },
          { key: "festive_button", label: "Button text" },
          { key: "festive_ends_at", label: "Sale ends at (optional)", type: "datetime" },
          { key: "festive_image", label: "Banner photo link (optional)", hint: "Leave blank to use the built-in diya & marigold photo." },
        ]}
        saveLabel="Save festive banner"
      />
    </div>
  );
}
