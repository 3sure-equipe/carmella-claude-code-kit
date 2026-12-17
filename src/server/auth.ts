import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";

export const SESSION_COOKIE = "carmella_session";
const SESSION_DAYS = 7;

export type SessionUser = { id: number; email: string; name: string; role: "owner" | "admin" };

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
  db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(sha256(token), userId, expires.toISOString());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) getDb().prepare("DELETE FROM sessions WHERE id = ?").run(sha256(token));
  jar.delete(SESSION_COOKIE);
}

/** Usuário da sessão atual, validado no servidor a cada chamada. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const row = getDb()
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, s.expires_at FROM sessions s
       JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
    )
    .get(sha256(token)) as (SessionUser & { expires_at: string }) | undefined;
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

/** Use no início de TODA página/ação administrativa. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "owner") redirect("/admin?erro=permissao");
  return user;
}

/* Limite de tentativas de login: 5 por 15 minutos por e-mail+IP. */
const WINDOW_MS = 15 * 60_000;
const MAX_ATTEMPTS = 5;

async function attemptKey(email: string) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
  return sha256(`${email.toLowerCase()}|${ip}`);
}

export async function isRateLimited(email: string): Promise<boolean> {
  const key = await attemptKey(email);
  const row = getDb().prepare("SELECT count, window_start FROM login_attempts WHERE key = ?").get(key) as
    | { count: number; window_start: number }
    | undefined;
  return !!row && Date.now() - row.window_start < WINDOW_MS && row.count >= MAX_ATTEMPTS;
}

export async function registerFailedAttempt(email: string): Promise<void> {
  const key = await attemptKey(email);
  const db = getDb();
  const row = db.prepare("SELECT count, window_start FROM login_attempts WHERE key = ?").get(key) as
    | { count: number; window_start: number }
    | undefined;
  if (!row || Date.now() - row.window_start >= WINDOW_MS) {
    db.prepare("INSERT OR REPLACE INTO login_attempts (key, count, window_start) VALUES (?, 1, ?)").run(key, Date.now());
  } else {
    db.prepare("UPDATE login_attempts SET count = count + 1 WHERE key = ?").run(key);
  }
}

export async function clearAttempts(email: string): Promise<void> {
  getDb().prepare("DELETE FROM login_attempts WHERE key = ?").run(await attemptKey(email));
}
