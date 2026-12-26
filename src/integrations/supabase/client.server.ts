// Server-only privileged database client (skips permission rules).
// Load inside server handlers: const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { QueryBuilder } from "./query-builder";
import { execute, type Ctx } from "@/server-db/engine.server";
import { runRpc } from "@/server-db/rpc.server";

export function scopedClient(ctx: Ctx) {
  return {
    from: (table: string) => new QueryBuilder(table, (d) => execute(ctx, d)),
    rpc: (name: string, args?: unknown) => runRpc(ctx, name, args ?? {}),
  } as unknown as SupabaseClient<Database>;
}

export const supabaseAdmin = scopedClient({ userId: null, isAdmin: true, privileged: true });
