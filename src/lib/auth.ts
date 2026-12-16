import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

export const SESSION_COOKIE = "learnify_session";

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: number, remember = true) {
  const token = randomBytes(32).toString("hex");
  const days = remember ? 30 : 1;
  const expiresAt = new Date(Date.now() + days * 864e5);
  // only a hash of the token is stored, so a database leak can't be replayed as a login
  await db.insert(sessions).values({ token: sha(token), userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, sha(token)));
  jar.delete(SESSION_COOKIE);
}

/** Resolves the signed-in user on the server. Every data route scopes its queries to this id. */
export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.token, sha(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row?.user ?? null;
}

export const publicUser = (u: typeof users.$inferSelect) => ({
  id: u.id, fullName: u.fullName, email: u.email,
  university: u.university, fieldOfStudy: u.fieldOfStudy, createdAt: u.createdAt,
});

export function passwordProblem(p: string) {
  if (p.length < 8) return "Use at least 8 characters for your password.";
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return "Your password needs both letters and at least one number.";
  return null;
}
