"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, destroySession, throttle } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { publicDemo, publicDemoMessage } from "@/lib/public-demo";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

async function clientKey(prefix: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return `${prefix}:${ip}`;
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  if (publicDemo) return { error: publicDemoMessage };
  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const accept = fd.get("accept") === "on";
  const fields = { name, email };

  if (!throttle(await clientKey("signup"), 10)) return { error: "Çok fazla deneme yapıldı. 10 dakika sonra tekrar dene.", fields };
  if (name.length < 2) return { error: "Adını en az 2 karakter olarak yaz.", fields };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Geçerli bir e-posta adresi yaz.", fields };
  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı.", fields };
  if (!accept) return { error: "Devam etmek için kullanım koşullarını kabul etmelisin.", fields };
  const user = run("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING", email, name.slice(0, 80), hashPassword(password));
  if (user.changes === 0) return { error: "Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.", fields };
  await createSession(user.id);
  redirect("/panel?hosgeldin=1");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  if (publicDemo) return { error: publicDemoMessage };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = String(fd.get("next") ?? "");
  const fields = { email };
  if (!throttle(await clientKey("login"), 10)) return { error: "Çok fazla hatalı deneme. 10 dakika sonra tekrar dene.", fields };
  const user = get<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = ?", email);
  if (!user || !verifyPassword(password, user.password_hash)) return { error: "E-posta veya şifre hatalı.", fields };
  await createSession(user.id);
  redirect(next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/panel");
}

export async function logout() {
  if (publicDemo) redirect("/");
  await destroySession();
  redirect("/");
}
