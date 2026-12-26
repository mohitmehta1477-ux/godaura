import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { settingDefaults, type SettingKey } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type SettingField = {
  key: SettingKey;
  label: string;
  type?: "text" | "textarea" | "number" | "toggle" | "datetime";
  hint?: string;
  rows?: number;
};

export function useAdminSettings() {
  return useQuery({
    queryKey: ["site-settings-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("key,value");
      if (error) throw error;
      const map = { ...settingDefaults } as Record<string, string>;
      for (const row of data ?? []) map[row.key] = row.value;
      return map;
    },
  });
}

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: Partial<Record<SettingKey, string>>) => {
      const rows = Object.entries(values).map(([key, value]) => ({
        key,
        value: value ?? "",
        updated_at: new Date().toISOString(),
      }));
      const { error } = await supabase.from("site_settings").upsert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["site-settings"] });
      qc.invalidateQueries({ queryKey: ["site-settings-admin"] });
      qc.invalidateQueries({ queryKey: ["order-quote"] });
    },
  });
}

/** A small form that edits a group of store settings and saves them together. */
export function SettingsForm({
  title,
  description,
  fields,
  saveLabel = "Save",
  validate,
  children,
}: {
  title: string;
  description?: string;
  fields: SettingField[];
  saveLabel?: string;
  validate?: (values: Record<string, string>) => string | null;
  children?: ReactNode;
}) {
  const { data: saved, isLoading } = useAdminSettings();
  const save = useSaveSettings();
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const values: Record<string, string> = draft ?? saved ?? (settingDefaults as Record<string, string>);
  const set = (key: string, value: string) => setDraft({ ...values, [key]: value });

  return (
    <form
      className="space-y-4 border border-border bg-card p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const problem = validate?.(values);
        if (problem) {
          toast.error(problem);
          return;
        }
        const payload: Partial<Record<SettingKey, string>> = {};
        for (const f of fields) payload[f.key] = (values[f.key] ?? "").trim();
        save.mutate(payload, {
          onSuccess: () => {
            toast.success(`${title} saved`);
            setDraft(null);
          },
          onError: (err) => toast.error(err instanceof Error ? err.message : "Could not save"),
        });
      }}
    >
      <div>
        <h2 className="font-display text-2xl">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
      {fields.map((f) => {
        const id = `setting-${f.key}`;
        const value = values[f.key] ?? "";
        if (f.type === "toggle") {
          return (
            <label key={f.key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={value === "true"} onChange={(e) => set(f.key, e.target.checked ? "true" : "false")} />
              {f.label}
            </label>
          );
        }
        return (
          <div key={f.key} className="space-y-2">
            <Label htmlFor={id}>{f.label}</Label>
            {f.type === "textarea" ? (
              <Textarea id={id} rows={f.rows ?? 6} value={value} onChange={(e) => set(f.key, e.target.value)} />
            ) : (
              <Input
                id={id}
                type={f.type === "number" ? "number" : f.type === "datetime" ? "datetime-local" : "text"}
                min={f.type === "number" ? 0 : undefined}
                value={f.type === "datetime" ? toLocalInput(value) : value}
                onChange={(e) => set(f.key, f.type === "datetime" ? fromLocalInput(e.target.value) : e.target.value)}
              />
            )}
            {f.hint ? <p className="text-xs text-muted-foreground">{f.hint}</p> : null}
          </div>
        );
      })}
      <Button type="submit" disabled={save.isPending || isLoading}>
        {save.isPending ? "Saving…" : saveLabel}
      </Button>
    </form>
  );
}

function toLocalInput(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(local: string) {
  if (!local) return "";
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}
