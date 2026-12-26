import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Loader2, Upload } from "lucide-react";
import { SLIDE_PHOTO_ACCEPT, uploadSlidePhoto } from "@/lib/slide-photo";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type SlideForm = {
  id?: string;
  image_url: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  sort_order: string;
  is_active: boolean;
};

const emptyForm: SlideForm = {
  image_url: "",
  eyebrow: "",
  title: "",
  subtitle: "",
  sort_order: "0",
  is_active: true,
};

export function HeroSlidesManager() {
  const qc = useQueryClient();
  const [form, setForm] = useState<SlideForm>(emptyForm);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    setUploadError("");
    try {
      const image_url = await uploadSlidePhoto(file);
      setForm((current) => ({ ...current, image_url }));
      toast.success("Photo uploaded");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Photo upload failed";
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const { data: slides = [] } = useQuery({
    queryKey: ["admin-hero-slides"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hero_slides")
        .select("id,image_url,eyebrow,title,subtitle,sort_order,is_active")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-hero-slides"] });
    qc.invalidateQueries({ queryKey: ["hero-slides"] });
  };

  const saveSlide = useMutation({
    mutationFn: async (values: SlideForm) => {
      const payload = {
        image_url: values.image_url.trim(),
        eyebrow: values.eyebrow.trim(),
        title: values.title.trim(),
        subtitle: values.subtitle.trim(),
        sort_order: Number(values.sort_order || 0),
        is_active: values.is_active,
        updated_at: new Date().toISOString(),
      };
      const { error } = values.id
        ? await supabase.from("hero_slides").update(payload).eq("id", values.id)
        : await supabase.from("hero_slides").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Slide saved");
      setForm(emptyForm);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteSlide = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("hero_slides").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Slide deleted");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleSlide = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("hero_slides")
        .update({ is_active, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => refresh(),
    onError: (e: Error) => toast.error(e.message),
  });

  const moveSlide = useMutation({
    mutationFn: async ({ id, dir }: { id: string; dir: -1 | 1 }) => {
      const idx = slides.findIndex((s) => s.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= slides.length) return;
      const cur = slides[idx];
      const nxt = slides[target];
      if (!cur || !nxt) return;
      const same = cur.sort_order === nxt.sort_order;
      const [a, b] = await Promise.all([
        supabase
          .from("hero_slides")
          .update({
            sort_order: same ? nxt.sort_order + dir : nxt.sort_order,
            updated_at: new Date().toISOString(),
          })
          .eq("id", cur.id),
        supabase
          .from("hero_slides")
          .update({ sort_order: cur.sort_order, updated_at: new Date().toISOString() })
          .eq("id", nxt.id),
      ]);
      if (a.error) throw a.error;
      if (b.error) throw b.error;
    },
    onSuccess: () => refresh(),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
      <form
        className="h-fit space-y-4 border border-border bg-card p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (uploading) return;
          if (!form.image_url.trim() || !form.title.trim()) {
            toast.error("Photo and heading are required");
            return;
          }
          saveSlide.mutate(form);
        }}
      >
        <h2 className="font-display text-2xl">{form.id ? "Edit slide" : "Add slide"}</h2>
        <div className="space-y-2">
          <Label htmlFor="s-photo">Photo</Label>
          <input
            ref={fileInput}
            id="s-photo"
            type="file"
            accept={SLIDE_PHOTO_ACCEPT}
            className="hidden"
            disabled={uploading || saveSlide.isPending}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadPhoto(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            disabled={uploading || saveSlide.isPending}
            onClick={() => fileInput.current?.click()}
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? "Uploading photo…" : "Upload photo"}
          </Button>
          {uploadError ? <p role="alert" className="text-sm text-destructive">{uploadError}</p> : null}
          <Label htmlFor="s-image">Or photo link</Label>
          <Input
            id="s-image"
            required
            placeholder="/images/hero.jpg or https://…"
            value={form.image_url}
            onChange={(e) => setForm({ ...form, image_url: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="s-eyebrow">Small text above heading</Label>
          <Input
            id="s-eyebrow"
            value={form.eyebrow}
            onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="s-title">Heading</Label>
          <Input
            id="s-title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="s-subtitle">Subtext</Label>
          <Textarea
            id="s-subtitle"
            rows={3}
            value={form.subtitle}
            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="s-order">Order (lower shows first)</Label>
          <Input
            id="s-order"
            type="number"
            value={form.sort_order}
            onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />
          Show on home page
        </label>
        {form.image_url ? (
          <img
            src={form.image_url}
            alt="Slide preview"
            className="h-32 w-full border border-border object-cover"
          />
        ) : null}
        <div className="flex gap-2">
          <Button type="submit" disabled={saveSlide.isPending || uploading}>
            {form.id ? "Update slide" : "Add slide"}
          </Button>
          {form.id ? (
            <Button type="button" variant="outline" disabled={uploading} onClick={() => setForm(emptyForm)}>
              Cancel
            </Button>
          ) : null}
        </div>
      </form>

      <div className="border border-border">
        {slides.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No slides yet — add one on the left.</p>
        ) : (
          slides.map((s, i) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center gap-3 border-b border-border p-4 last:border-b-0"
            >
              <img
                src={s.image_url || "/images/hero.jpg"}
                alt=""
                loading="lazy"
                className="h-14 w-20 shrink-0 object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {s.eyebrow} · {s.subtitle}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {i + 1}
                  {s.is_active ? " · shown" : " · hidden"}
                </p>
              </div>
              <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Move slide up"
                  disabled={i === 0 || moveSlide.isPending}
                  onClick={() => moveSlide.mutate({ id: s.id, dir: -1 })}
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Move slide down"
                  disabled={i === slides.length - 1 || moveSlide.isPending}
                  onClick={() => moveSlide.mutate({ id: s.id, dir: 1 })}
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() =>
                    setForm({
                      id: s.id,
                      image_url: s.image_url,
                      eyebrow: s.eyebrow,
                      title: s.title,
                      subtitle: s.subtitle,
                      sort_order: String(s.sort_order),
                      is_active: s.is_active,
                    })
                  }
                >
                  Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => toggleSlide.mutate({ id: s.id, is_active: !s.is_active })}>
                  {s.is_active ? "Hide" : "Show"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (confirm("Delete this slide?")) deleteSlide.mutate(s.id);
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
