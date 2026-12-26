import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => ({ upload: vi.fn(), getPublicUrl: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from: storage.from } } }));
import { uploadSlidePhoto } from "@/lib/slide-photo";

describe("slide photo uploads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storage.from.mockReturnValue(storage);
    storage.upload.mockResolvedValue({ error: null });
    storage.getPublicUrl.mockReturnValue({ data: { publicUrl: "https://example.com/photo.jpg" } });
  });
  it("uploads a chosen photo and returns the URL for the slide", async () => {
    const file = new File(["photo"], "photo.jpg", { type: "image/jpeg" });
    expect(await uploadSlidePhoto(file)).toBe("https://example.com/photo.jpg");
    expect(storage.from).toHaveBeenCalledWith("hero-slides");
    expect(storage.upload).toHaveBeenCalledWith(expect.stringMatching(/\.jpg$/), file, { contentType: "image/jpeg", upsert: false });
  });
  it("does not replace the slide image when upload fails", async () => {
    storage.upload.mockResolvedValue({ error: { message: "Bucket not found" } });
    await expect(uploadSlidePhoto(new File(["photo"], "photo.png", { type: "image/png" }))).rejects.toThrow("allow public buckets");
    expect(storage.getPublicUrl).not.toHaveBeenCalled();
  });
});