import { createFileRoute } from "@tanstack/react-router";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export const Route = createFileRoute("/uploads/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const m = String(params._splat ?? "").match(/^(hero-slides|product-images)\/([0-9a-f-]{36})\.(jpg|png|webp)$/);
        if (!m) return new Response("Not found", { status: 404 });
        const { uploadDir } = await import("@/server-db/uploads.server");
        const { readFile } = await import("node:fs/promises");
        const path = await import("node:path");
        try {
          const body = await readFile(path.join(uploadDir(), m[1], `${m[2]}.${m[3]}`));
          return new Response(body, { headers: { "content-type": MIME[m[3]], "cache-control": "public, max-age=31536000, immutable" } });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  },
});
