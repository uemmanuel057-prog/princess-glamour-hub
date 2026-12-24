"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { loginSchema, registerSchema } from "@/lib/validators";

export type AuthState = { error?: string; next?: string };

/** Only allow same-site relative redirects after sign-in. */
function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/account";
}

// Simple in-memory throttle per email. For multi-instance deployments use a shared store (e.g. Upstash Redis).
const attempts = new Map<string, { n: number; until: number }>();
function throttled(key: string) {
  const a = attempts.get(key);
  return Boolean(a && a.n >= 5 && a.until > Date.now());
}
function recordFailure(key: string) {
  const a = attempts.get(key);
  const n = a && a.until > Date.now() ? a.n + 1 : 1;
  attempts.set(key, { n, until: Date.now() + 15 * 60 * 1000 });
}

export async function login(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { email, password } = parsed.data;
  if (throttled(email)) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    recordFailure(email);
    return { error: "Email or password is incorrect." };
  }
  attempts.delete(email);
  await createSession(user.id);
  const next = safeNext(fd.get("next"));
  return { next: user.role === "ADMIN" && next === "/account" ? "/admin" : next };
}

export async function register(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { name, email, password } = parsed.data;

  const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) return { error: "An account with this email already exists. Try signing in." };

  const user = await db.user.create({ data: { name, email, passwordHash: await hashPassword(password) } });
  // Guest orders are NOT auto-linked by email: without email verification that would let anyone
  // register with someone else's address and read their orders. Add verification first if you want this.
  await createSession(user.id);
  return { next: safeNext(fd.get("next")) };
}

export async function logout() {
  await destroySession();
  redirect("/");
}
