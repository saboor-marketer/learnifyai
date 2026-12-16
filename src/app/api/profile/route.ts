import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { currentUser, hashPassword, passwordProblem, publicUser, verifyPassword } from "@/lib/auth";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return bad("Please sign in first.", 401);
  const b = await req.json().catch(() => ({}));

  if (b.action === "password") {
    if (!verifyPassword(String(b.current ?? ""), user.passwordHash))
      return bad("Your current password isn't right.", 401);
    const problem = passwordProblem(String(b.next ?? ""));
    if (problem) return bad(problem);
    if (String(b.next) !== String(b.confirm ?? "")) return bad("The new passwords don't match.");
    await db.update(users).set({ passwordHash: hashPassword(String(b.next)) }).where(eq(users.id, user.id));
    return NextResponse.json({ ok: true });
  }

  const fullName = String(b.fullName ?? "").trim();
  if (fullName.length < 2) return bad("Your name can't be empty.");
  const [updated] = await db.update(users).set({
    fullName,
    university: String(b.university ?? "").trim().slice(0, 120),
    fieldOfStudy: String(b.fieldOfStudy ?? "").trim().slice(0, 120),
  }).where(eq(users.id, user.id)).returning();
  return NextResponse.json({ user: publicUser(updated) });
}
