import { uploadPublicPhoto } from "@/lib/photo-upload";

export const PRODUCT_PHOTO_LIMIT = 12;
export const PRODUCT_PHOTO_BUCKET = "product-images";

/** All photos for a product, main photo first. Older products only have image_url. */
export function productImages(product: { images?: string[] | null; image_url?: string | null }): string[] {
  const list = (product.images ?? []).filter((u) => u.trim() !== "");
  if (list.length > 0) return list;
  return product.image_url ? [product.image_url] : [];
}

/** Adds new photos after existing ones, skipping duplicates and stopping at the limit. */
export function addPhotos(current: string[], added: string[]): string[] {
  const next = [...current];
  for (const url of added) {
    const clean = url.trim();
    if (!clean || next.includes(clean)) continue;
    if (next.length >= PRODUCT_PHOTO_LIMIT) break;
    next.push(clean);
  }
  return next;
}

export function makeMainPhoto(current: string[], index: number): string[] {
  if (index <= 0 || index >= current.length) return current;
  const next = [...current];
  const [picked] = next.splice(index, 1);
  return picked === undefined ? current : [picked, ...next];
}

export function movePhoto(current: string[], index: number, direction: -1 | 1): string[] {
  const target = index + direction;
  if (index < 0 || index >= current.length || target < 0 || target >= current.length) return current;
  const next = [...current];
  const a = next[index] as string;
  next[index] = next[target] as string;
  next[target] = a;
  return next;
}

export function removePhoto(current: string[], index: number): string[] {
  return current.filter((_, i) => i !== index);
}

/** Uploads several photos; returns the URLs that worked and the errors for those that didn't. */
export async function uploadProductPhotos(files: File[]) {
  const results = await Promise.allSettled(files.map((f) => uploadPublicPhoto(PRODUCT_PHOTO_BUCKET, f)));
  const urls: string[] = [];
  const errors: string[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") urls.push(r.value);
    else errors.push(`${files[i]?.name ?? "Photo"}: ${r.reason instanceof Error ? r.reason.message : "upload failed"}`);
  });
  return { urls, errors };
}
