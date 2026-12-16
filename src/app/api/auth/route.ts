import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession, currentUser, destroySession, hashPassword,
  passwordProblem, publicUser, sha, verifyPassword,
} from "@/lib/auth";
import { ensureDemoUser, logActivity } from "@/lib/server";
import { geminiConfigured } from "@/lib/study-engine";

const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function GET() {
  const user = await currentUser();
  return NextResponse.json({ user: user ? publicUser(user) : null, gemini: geminiConfigured() });
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const action = String(b.action ?? "");
  const email = String(b.email ?? "").trim().toLowerCase();

  if (action === "logout") { await destroySession(); return NextResponse.json({ ok: true }); }

  if (action === "demo") {
    const user = await ensureDemoUser();
    await createSession(user.id);
    return NextResponse.json({ user: publicUser(user) });
  }

  if (action === "register") {
    const fullName = String(b.fullName ?? "").trim();
    const password = String(b.password ?? "");
    if (fullName.length < 2) return bad("Tell us your full name so your dashboard can greet you properly.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("That email address doesn't look complete.");
    const problem = passwordProblem(password);
    if (problem) return bad(problem);
    if (password !== String(b.confirmPassword ?? "")) return bad("The two passwords don't match.");
    const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (taken) return bad("There's already an account with this email. Try signing in instead.", 409);
    const [user] = await db.insert(users).values({
      fullName, email, passwordHash: hashPassword(password),
      university: String(b.university ?? "").trim(), fieldOfStudy: String(b.fieldOfStudy ?? "").trim(),
    }).returning();
    await createSession(user.id);
    await logActivity(user.id, "account", "Created a Learnify account");
    return NextResponse.json({ user: publicUser(user) }, { status: 201 });
  }

  if (action === "login") {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !verifyPassword(String(b.password ?? ""), user.passwordHash))
      return bad("That email and password don't match an account. Check for typos and try again.", 401);
    await createSession(user.id, b.remember !== false);
    return NextResponse.json({ user: publicUser(user) });
  }

  if (action === "forgot") {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) return bad("We couldn't find an account with that email.", 404);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await db.update(users)
      .set({ resetCodeHash: sha(code), resetExpiresAt: new Date(Date.now() + 15 * 60_000) })
      .where(eq(users.id, user.id));
    // No mail provider is configured in this environment, so the code is shown
    // on screen and labelled as such. Swap this for an email send in production.
    return NextResponse.json({ ok: true, demoCode: code });
  }

  if (action === "reset") {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user?.resetCodeHash || user.resetCodeHash !== sha(String(b.code ?? "")))
      return bad("That reset code isn't right. Request a new one and try again.", 401);
    if (!user.resetExpiresAt || user.resetExpiresAt < new Date())
      return bad("That code has expired. Request a fresh one.", 401);
    const problem = passwordProblem(String(b.password ?? ""));
    if (problem) return bad(problem);
    await db.update(users)
      .set({ passwordHash: hashPassword(String(b.password)), resetCodeHash: null, resetExpiresAt: null })
      .where(eq(users.id, user.id));
    await createSession(user.id);
    return NextResponse.json({ user: publicUser(user) });
  }

  return bad("Unknown action.");
}
