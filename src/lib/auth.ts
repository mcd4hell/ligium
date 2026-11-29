import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { get, run } from "./db";
import { randomToken, sha256 } from "./password";
import { publicDemo } from "./public-demo";

const COOKIE = "ligium_session";
const MAX_AGE_DAYS = 30;

export type User = { id: number; email: string; name: string };

export async function createSession(userId: number) {
  const token = randomToken();
  const expires = Date.now() + MAX_AGE_DAYS * 86400_000;
  run("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", sha256(token), userId, expires);
  run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL === "1" || process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: MAX_AGE_DAYS * 86400,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", sha256(token));
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  if (publicDemo) return null;
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const row = get<User & { expires_at: number }>(
    `SELECT u.id, u.email, u.name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
    sha256(token),
  );
  if (!row || row.expires_at < Date.now()) return null;
  return { id: row.id, email: row.email, name: row.name };
}

export async function requireUser(): Promise<User> {
  if (publicDemo) redirect("/");
  const u = await currentUser();
  if (!u) redirect("/giris");
  return u;
}

// Simple in-memory throttle for login/signup attempts (per process).
const attempts = new Map<string, { n: number; until: number }>();
export function throttle(key: string, limit = 8, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || a.until < now) {
    attempts.set(key, { n: 1, until: now + windowMs });
    return true;
  }
  a.n++;
  return a.n <= limit;
}
