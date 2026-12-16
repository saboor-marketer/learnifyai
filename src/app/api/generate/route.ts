import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, materials } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { logActivity } from "@/lib/server";
import { generateMaterial, type MaterialKind } from "@/lib/study-engine";

export const runtime = "nodejs";
export const maxDuration = 120;

const KINDS: MaterialKind[] = ["summary_quick", "summary_detailed", "summary_exam", "mcqs", "flashcards", "short_questions"];
const LABELS: Record<MaterialKind, string> = {
  summary_quick: "quick summary", summary_detailed: "detailed summary", summary_exam: "exam notes",
  mcqs: "MCQs", flashcards: "flashcards", short_questions: "short questions",
};
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return bad("Please sign in first.", 401);
  const b = await req.json().catch(() => ({}));
  const kind = b.type as MaterialKind;
  if (!KINDS.includes(kind)) return bad("We don't know how to generate that yet.");
  const count = Math.min(30, Math.max(3, Number(b.count) || 10));

  const [doc] = await db.select().from(documents)
    .where(and(eq(documents.id, Number(b.documentId)), eq(documents.userId, user.id))).limit(1);
  if (!doc) return bad("That document isn't in your library.", 404);

  const { content, engine, notice } = await generateMaterial(kind, doc.extractedText, doc.title, count);
  const made = Array.isArray(content?.questions) ? content.questions.length
    : Array.isArray(content?.cards) ? content.cards.length : null;
  if (made !== null && made === 0) return bad("This lecture doesn't contain enough distinct concepts for that. Try a longer document.", 422);

  const [existing] = await db.select().from(materials)
    .where(and(eq(materials.documentId, doc.id), eq(materials.type, kind))).limit(1);
  const [material] = existing
    ? await db.update(materials).set({ content, engine, updatedAt: new Date() }).where(eq(materials.id, existing.id)).returning()
    : await db.insert(materials).values({ documentId: doc.id, userId: user.id, type: kind, title: doc.title, content, engine }).returning();

  await logActivity(user.id, kind.startsWith("summary") ? "summary" : kind,
    `Generated ${made ? `${made} ` : ""}${LABELS[kind]} from “${doc.title}”`, doc.id);
  return NextResponse.json({ material, notice, requested: count, made });
}
