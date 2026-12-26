// Browser-side data and login client for the Hostinger (MySQL) build.
// Keeps the same shape the shop's pages already use.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { QueryBuilder, type DbResult } from "./query-builder";
import {
  runQuery, runRpc, getSessionFn, sendCodeFn, verifyCodeFn, passwordLoginFn, signOutFn,
} from "./bridge.functions";

type Listener = (event: string, session: any) => void;
const listeners = new Set<Listener>();
let cached: { user: { id: string; email: string } } | null | undefined;

async function loadSession() {
  const { user } = await getSessionFn();
  cached = user ? { user: { ...user, app_metadata: {}, user_metadata: {} } as any } : null;
  return cached;
}
function emit(event: string) {
  for (const l of listeners) l(event, cached ?? null);
}
const err = (message: string | null) => (message ? { message, name: "AuthError", status: 400 } : null);

const auth = {
  async getSession() {
    return { data: { session: await loadSession() }, error: null };
  },
  async getUser() {
    const s = await loadSession();
    return { data: { user: s?.user ?? null }, error: s ? null : err("Not signed in") };
  },
  onAuthStateChange(cb: Listener) {
    listeners.add(cb);
    return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
  },
  async signInWithOtp({ email }: { email: string }) {
    const r = await sendCodeFn({ data: { email } });
    return { data: {}, error: err(r.error) };
  },
  async verifyOtp({ email, token }: { email: string; token: string }) {
    const r = await verifyCodeFn({ data: { email, code: token } });
    if (!r.error) { await loadSession(); emit("SIGNED_IN"); }
    return { data: { session: cached ?? null }, error: err(r.error) };
  },
  async signInWithPassword({ email, password }: { email: string; password: string }) {
    const r = await passwordLoginFn({ data: { email, password } });
    if (!r.error) { await loadSession(); emit("SIGNED_IN"); }
    return { data: { session: cached ?? null }, error: err(r.error) };
  },
  async signOut() {
    await signOutFn();
    cached = null;
    emit("SIGNED_OUT");
    return { error: null };
  },
  async exchangeCodeForSession() {
    return { data: null, error: err("Sign-in links are not used. Use the emailed code.") };
  },
};

const storage = {
  from(bucket: string) {
    return {
      async upload(path: string, file: File) {
        const fd = new FormData();
        fd.append("bucket", bucket);
        fd.append("name", path);
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd, headers: { "x-shop-client": "1" }, credentials: "same-origin" });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) return { data: null, error: { message: body.error ?? "Upload failed" } };
        return { data: { path: body.path }, error: null };
      },
      getPublicUrl(path: string) {
        return { data: { publicUrl: `/uploads/${bucket}/${path}` } };
      },
    };
  },
};

const client = {
  from: (table: string) => new QueryBuilder(table, (desc) => runQuery({ data: desc }) as Promise<DbResult>),
  rpc: (name: string, args?: unknown) => runRpc({ data: { name, args: args ?? {} } }) as Promise<DbResult>,
  auth,
  storage,
};

export const supabase = client as unknown as SupabaseClient<Database>;
