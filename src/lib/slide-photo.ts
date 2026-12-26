import { PHOTO_ACCEPT, PHOTO_MAX_BYTES, uploadPublicPhoto } from "@/lib/photo-upload";

export const SLIDE_PHOTO_ACCEPT = PHOTO_ACCEPT;
export const SLIDE_PHOTO_MAX_BYTES = PHOTO_MAX_BYTES;

export function uploadSlidePhoto(file: File): Promise<string> {
  return uploadPublicPhoto("hero-slides", file);
}
