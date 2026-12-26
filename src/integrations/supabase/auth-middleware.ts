// Requires a signed-in shopper (session cookie) for a server function.
import { createMiddleware } from "@tanstack/react-start";

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { currentCtx } = await import("@/server-db/auth.server");
  const { scopedClient } = await import("./client.server");
  const { user, ...ctx } = await currentCtx();
  if (!user) throw new Error("Unauthorized: please sign in");
  return next({
    context: {
      supabase: scopedClient(ctx),
      userId: user.id,
      claims: { sub: user.id, email: user.email },
    },
  });
});
