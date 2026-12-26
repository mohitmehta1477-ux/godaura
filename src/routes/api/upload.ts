import { createFileRoute } from "@tanstack/react-router";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const BUCKETS = new Set(["hero-slides", "product-images"]);

export const Route = createFileRoute("/api/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
        if (request.headers.get("x-shop-client") !== "1") return json(403, { error: "Forbidden" });
        const { currentCtx } = await import("@/server-db/auth.server");
        const ctx = await currentCtx();
        if (!ctx.isAdmin) return json(403, { error: "Only the store admin can upload photos" });
        const fd = await request.formData();
        const bucket = String(fd.get("bucket") ?? "");
        const file = fd.get("file");
        if (!BUCKETS.has(bucket) || !(file instanceof File)) return json(400, { error: "Invalid upload" });
        const ext = TYPES[file.type];
        if (!ext) return json(400, { error: "Choose a JPG, PNG or WebP photo" });
        if (file.size === 0 || file.size > 10 * 1024 * 1024) return json(400, { error: "Photo must be 10 MB or smaller" });
        const { uploadDir } = await import("@/server-db/uploads.server");
        const { mkdir, writeFile } = await import("node:fs/promises");
        const path = await import("node:path");
        const asked = String(fd.get("name") ?? "");
        const name = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(asked) && asked.endsWith(`.${ext}`) ? asked : `${crypto.randomUUID()}.${ext}`;
        const dir = path.join(uploadDir(), bucket);
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()), { flag: "wx" });
        return json(200, { path: name });
      },
    },
  },
});
