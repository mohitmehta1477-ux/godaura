import defaultLogo from "@/assets/logo.png";
import { useSettings } from "@/lib/settings";

export const LOGO_MAX_SIDE = 400;
export const LOGO_MAX_BYTES = 5 * 1024 * 1024;

/** The store logo chosen in admin, or the original logo when none is set. */
export function useLogo() {
  const setting = useSettings();
  const custom = setting("logo_url").trim();
  return custom || defaultLogo;
}

/**
 * Shrinks a chosen logo in the browser and returns it as a small image text,
 * so it can be saved with the store settings without a photo storage bucket.
 */
export async function logoFileToDataUrl(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) {
    throw new Error("Choose a PNG, JPG, WebP or SVG logo");
  }
  if (file.size > LOGO_MAX_BYTES) throw new Error("Logo must be 5 MB or smaller");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read this logo file"));
      el.src = url;
    });
    const w = img.naturalWidth || LOGO_MAX_SIDE;
    const h = img.naturalHeight || LOGO_MAX_SIDE;
    const scale = Math.min(1, LOGO_MAX_SIDE / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare the logo");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
