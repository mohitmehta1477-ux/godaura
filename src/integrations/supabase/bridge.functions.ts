// Server functions behind the browser database/auth client.
import { createServerFn } from "@tanstack/react-start";
import type { QueryDesc } from "./query-builder";

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");

export const runQuery = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => d as QueryDesc)
  .handler(async ({ data }) => {
    const { currentCtx } = await import("@/server-db/auth.server");
    const { execute } = await import("@/server-db/engine.server");
    const { user: _u, ...ctx } = await currentCtx();
    return execute(ctx, { ...data, filters: data.filters ?? [], order: data.order ?? [] });
  });

export const runRpc = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => d as { name: string; args: unknown })
  .handler(async ({ data }) => {
    const { currentCtx } = await import("@/server-db/auth.server");
    const rpc = await import("@/server-db/rpc.server");
    const { user: _u, ...ctx } = await currentCtx();
    return rpc.runRpc(ctx, str(data.name, 60), data.args);
  });

export const getSessionFn = createServerFn({ method: "GET" }).handler(async () => {
  const { currentUser } = await import("@/server-db/auth.server");
  return { user: await currentUser() };
});

export const sendCodeFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => ({ email: str((d as any)?.email, 255) }))
  .handler(async ({ data }) => (await import("@/server-db/auth.server")).sendLoginCode(data.email));

export const verifyCodeFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => ({ email: str((d as any)?.email, 255), code: str((d as any)?.code, 12) }))
  .handler(async ({ data }) => (await import("@/server-db/auth.server")).verifyLoginCode(data.email, data.code));

export const passwordLoginFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => ({ email: str((d as any)?.email, 255), password: str((d as any)?.password, 200) }))
  .handler(async ({ data }) => (await import("@/server-db/auth.server")).passwordLogin(data.email, data.password));

export const signOutFn = createServerFn({ method: "POST" }).handler(async () => {
  await (await import("@/server-db/auth.server")).signOut();
  return { ok: true };
});
