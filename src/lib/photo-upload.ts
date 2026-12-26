import { supabase } from "@/integrations/supabase/client";

export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Uploads one photo to a public storage bucket and returns its public URL. */
export async function uploadPublicPhoto(bucketName: string, file: File): Promise<string> {
  const extension = extensions[file.type];
  if (!extension) throw new Error("Choose a JPG, PNG or WebP photo");
  if (file.size > PHOTO_MAX_BYTES) throw new Error("Photo must be 10 MB or smaller");
  if (file.size === 0) throw new Error("This photo is empty. Choose another photo");
  const bucket = supabase.storage.from(bucketName);
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    if (error.message.toLowerCase().includes("bucket not found")) {
      throw new Error(
        "Photo uploads are not enabled yet. Ask the workspace owner to allow public buckets in Settings → Privacy & Security, then finish photo upload setup.",
      );
    }
    throw new Error("Photo upload failed. Please try again.");
  }
  return bucket.getPublicUrl(path).data.publicUrl;
}
