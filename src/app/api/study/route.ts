import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cardProgress, documents, materials, quizAttempts, savedNotes } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { logActivity } from "@/lib/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Quiz attempts, flashcard progress and personal notes. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return bad("Please sign in first.", 401);
  const b = await req.json().catch(() => ({}));

  if (b.action === "quiz") {
    const [doc] = await db.select().from(documents)
      .where(and(eq(documents.id, Number(b.documentId)), eq(documents.userId, user.id))).limit(1);
    if (!doc) return bad("That document isn't in your library.", 404);
    const answers = Array.isArray(b.answers) ? b.answers.slice(0, 60) : [];
    if (!answers.length) return bad("There were no answers to score.");
    // score it here rather than trusting whatever the browser claimed
    const correct = answers.filter((a: { chosenIndex: number; correctIndex: number }) => a.chosenIndex === a.correctIndex).length;
    const percentage = Math.round((correct / answers.length) * 100);
    const [attempt] = await db.insert(quizAttempts).values({
      userId: user.id, documentId: doc.id, totalQuestions: answers.length,
      correctAnswers: correct, incorrectAnswers: answers.length - correct,
      percentage, durationSec: Math.min(7200, Math.max(0, Number(b.durationSec) || 0)), answers,
    }).returning();
    await logActivity(user.id, "quiz", `Scored ${percentage}% on “${doc.title}”`, doc.id);
    return NextResponse.json({ attempt }, { status: 201 });
  }

  if (b.action === "card") {
    const [mat] = await db.select().from(materials)
      .where(and(eq(materials.id, Number(b.materialId)), eq(materials.userId, user.id))).limit(1);
    if (!mat) return bad("Those flashcards aren't in your library.", 404);
    const cardKey = String(b.cardKey ?? "").slice(0, 200);
    await db.delete(cardProgress).where(and(
      eq(cardProgress.userId, user.id), eq(cardProgress.materialId, mat.id), eq(cardProgress.cardKey, cardKey),
    ));
    if (b.status === "understood" || b.status === "revision") {
      await db.insert(cardProgress).values({ userId: user.id, materialId: mat.id, cardKey, status: b.status });
    }
    return NextResponse.json({ ok: true });
  }

  if (b.action === "note") {
    const [doc] = await db.select({ id: documents.id }).from(documents)
      .where(and(eq(documents.id, Number(b.documentId)), eq(documents.userId, user.id))).limit(1);
    if (!doc) return bad("That document isn't in your library.", 404);
    const body = String(b.body ?? "").slice(0, 20000);
    const [existing] = await db.select().from(savedNotes)
      .where(and(eq(savedNotes.documentId, doc.id), eq(savedNotes.userId, user.id))).limit(1);
    if (existing) await db.update(savedNotes).set({ body, updatedAt: new Date() }).where(eq(savedNotes.id, existing.id));
    else await db.insert(savedNotes).values({ userId: user.id, documentId: doc.id, body });
    return NextResponse.json({ ok: true });
  }

  return bad("Unknown action.");
}
