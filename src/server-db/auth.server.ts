import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { getCookie, setCookie, deleteCookie } from "@tanstack/react-start/server";
import { db, q } from "./db.server";
import { isAdminUser, type Ctx } from "./engine.server";

const COOKIE = "ga_session";
const SESSION_DAYS = 30;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const secure = () => (process.env.PUBLIC_URL ?? "").startsWith("https://") || process.env.NODE_ENV === "production" && process.env.COOKIE_INSECURE !== "1";

export type SessionUser = { id: string; email: string };

export async function currentUser(): Promise<SessionUser | null> {
  const token = getCookie(COOKIE);
  if (!token) return null;
  const rows = await q<SessionUser>(await db(),
    "SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP(3)", [sha(token)]);
  return rows[0] ?? null;
}

export async function currentCtx(): Promise<Ctx & { user: SessionUser | null }> {
  const user = await currentUser();
  return { user, userId: user?.id ?? null, isAdmin: await isAdminUser(user?.id ?? null), privileged: false };
}

async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await (await db()).query("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)",
    [sha(token), userId, expires.toISOString().slice(0, 23).replace("T", " ")]);
  setCookie(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: secure(), path: "/", maxAge: SESSION_DAYS * 86400 });
}

export async function signOut() {
  const token = getCookie(COOKIE);
  if (token) await (await db()).query("DELETE FROM sessions WHERE token_hash = ?", [sha(token)]);
  deleteCookie(COOKIE, { path: "/" });
}

async function findOrCreateUser(email: string): Promise<string> {
  const p = await db();
  const [u] = await q<{ id: string }>(p, "SELECT id FROM users WHERE email = ?", [email]);
  if (u) return u.id;
  const id = randomUUID();
  await p.query("INSERT INTO users (id,email) VALUES (?,?)", [id, email]);
  await p.query("INSERT IGNORE INTO profiles (id) VALUES (?)", [id]);
  await p.query("INSERT IGNORE INTO user_roles (id,user_id,role) VALUES (?,?,?)", [randomUUID(), id, "user"]);
  return id;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendLoginCode(rawEmail: string): Promise<{ error: string | null }> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 255) return { error: "Enter a valid email address" };
  const p = await db();
  const [recent] = await q<{ created_at: string }>(p, "SELECT created_at FROM login_codes WHERE email = ? AND created_at > UTC_TIMESTAMP(3) - INTERVAL 45 SECOND", [email]);
  if (recent) return { error: "Please wait a minute before asking for another code" };
  const { readSettings, smtpFrom, sendMail } = await import("@/lib/store.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const s = await readSettings(supabaseAdmin);
  const cfg = smtpFrom(s);
  if (!cfg) return { error: "Email sign-in is not set up yet. Please contact the store." };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await p.query(
    "REPLACE INTO login_codes (email,code_hash,attempts,expires_at,created_at) VALUES (?,?,0,UTC_TIMESTAMP(3) + INTERVAL 10 MINUTE,UTC_TIMESTAMP(3))",
    [email, sha(email + ":" + code)]);
  const store = s["store_name"] || "The Goddess Aura";
  try {
    await sendMail(cfg, email, `${code} is your ${store} sign-in code`,
      `<div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px"><h2>${store}</h2><p>Your sign-in code is:</p><p style="font-size:32px;letter-spacing:8px;font-weight:bold">${code}</p><p style="color:#666">It works for 10 minutes. If you did not ask for it, ignore this email.</p></div>`);
  } catch (e) {
    console.error("login code email failed", e);
    return { error: "We could not send the email. Please try again in a moment." };
  }
  return { error: null };
}

export async function verifyLoginCode(rawEmail: string, code: string): Promise<{ error: string | null }> {
  const email = rawEmail.trim().toLowerCase();
  const p = await db();
  const [row] = await q<{ code_hash: string; attempts: number }>(p,
    "SELECT code_hash, attempts FROM login_codes WHERE email = ? AND expires_at > UTC_TIMESTAMP(3)", [email]);
  if (!row || row.attempts >= 5) return { error: "That code is wrong or has expired" };
  if (row.code_hash !== sha(email + ":" + code.replace(/\D/g, ""))) {
    await p.query("UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?", [email]);
    return { error: "That code is wrong or has expired" };
  }
  await p.query("DELETE FROM login_codes WHERE email = ?", [email]);
  const userId = await findOrCreateUser(email);
  if (await isAdminUser(userId)) return { error: "Store admins must sign in with a password." };
  await startSession(userId);
  return { error: null };
}

export async function passwordLogin(rawEmail: string, password: string): Promise<{ error: string | null }> {
  const email = rawEmail.trim().toLowerCase();
  const [u] = await q<{ id: string; password_hash: string | null }>(await db(), "SELECT id, password_hash FROM users WHERE email = ?", [email]);
  const ok = u?.password_hash ? await bcrypt.compare(password, u.password_hash) : await bcrypt.compare(password, "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv").catch(() => false);
  if (!u || !ok) return { error: "Wrong email or password" };
  await startSession(u.id);
  return { error: null };
}
