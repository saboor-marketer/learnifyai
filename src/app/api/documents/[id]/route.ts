import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { cardProgress, documents, materials, quizAttempts, savedNotes } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { analyse } from "@/lib/study-engine";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  const id = Number((await params).id);
  // userId is part of the condition, so another student's document simply doesn't exist here
  const [doc] = await db.select().from(documents)
    .where(and(eq(documents.id, id), eq(documents.userId, user.id))).limit(1);
  if (!doc) return NextResponse.json({ error: "That document isn't in your library." }, { status: 404 });

  const [mats, attempts, notes] = await Promise.all([
    db.select().from(materials).where(eq(materials.documentId, id)).orderBy(desc(materials.updatedAt)),
    db.select().from(quizAttempts).where(eq(quizAttempts.documentId, id)).orderBy(desc(quizAttempts.completedAt)).limit(10),
    db.select().from(savedNotes).where(and(eq(savedNotes.documentId, id), eq(savedNotes.userId, user.id))).limit(1),
  ]);
  const progress = mats.length
    ? await db.select().from(cardProgress).where(and(eq(cardProgress.userId, user.id), inArray(cardProgress.materialId, mats.map((m) => m.id))))
    : [];
  const a = analyse(doc.extractedText);
  return NextResponse.json({
    document: doc, materials: mats, attempts, progress,
    note: notes[0]?.body ?? "",
    analysis: { terms: a.terms.slice(0, 14), definitions: a.definitions.slice(0, 16), sentences: a.sentences.length, headings: a.headings.slice(0, 10) },
  });
}
