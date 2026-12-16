import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { db } from "@/db";
import { activities, documents, materials, quizAttempts } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { logActivity } from "@/lib/server";
import { SAMPLES } from "@/lib/samples";
import { analyse, cleanText } from "@/lib/study-engine";

// Vercel Functions reject request bodies over 4.5 MB by default, so stay
// comfortably below that instead of letting the platform return a raw 413.
const MAX_BYTES = 4 * 1024 * 1024;

export const runtime = "nodejs";
export const maxDuration = 120;
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Everything the dashboard and library need, scoped strictly to the signed-in user. */
export async function GET() {
  const user = await currentUser();
  if (!user) return bad("Please sign in first.", 401);
  const [docs, mats, attempts, acts] = await Promise.all([
    db.select().from(documents).where(eq(documents.userId, user.id)).orderBy(desc(documents.createdAt)),
    db.select({ id: materials.id, documentId: materials.documentId, type: materials.type, engine: materials.engine, updatedAt: materials.updatedAt })
      .from(materials).where(eq(materials.userId, user.id)),
    db.select().from(quizAttempts).where(eq(quizAttempts.userId, user.id)).orderBy(desc(quizAttempts.completedAt)),
    db.select().from(activities).where(eq(activities.userId, user.id)).orderBy(desc(activities.createdAt)).limit(14),
  ]);
  return NextResponse.json({
    documents: docs.map(({ extractedText, ...d }) => ({
      ...d,
      excerpt: cleanText(extractedText).replace(/\n+/g, " ").slice(0, 220),
      materials: mats.filter((m) => m.documentId === d.id).map((m) => m.type),
      bestScore: attempts.filter((a) => a.documentId === d.id).reduce<number | null>((b, a) => (b === null || a.percentage > b ? a.percentage : b), null),
      attempts: attempts.filter((a) => a.documentId === d.id).length,
    })),
    attempts: attempts.map(({ answers: _answers, ...a }) => a),
    activities: acts,
    summaryCount: mats.filter((m) => m.type.startsWith("summary")).length,
    materialCount: mats.length,
    samples: SAMPLES.map(({ text: _t, ...s }) => s),
  });
}

async function save(userId: number, values: typeof documents.$inferInsert) {
  const [doc] = await db.insert(documents).values(values).returning();
  await logActivity(userId, "upload", `Added “${doc.title}”`, doc.id);
  const a = analyse(doc.extractedText);
  return NextResponse.json({
    document: doc,
    preview: {
      terms: a.terms.slice(0, 10),
      definitions: a.definitions.length,
      sentences: a.sentences.length,
      excerpt: cleanText(doc.extractedText).slice(0, 1800),
    },
  }, { status: 201 });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return bad("Please sign in first.", 401);
  const type = req.headers.get("content-type") ?? "";

  /* ---- real PDF upload ---- */
  if (type.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return bad("No file arrived. Try choosing the PDF again.");
    if (file.size === 0) return bad("That file is empty.");
    if (file.size > MAX_BYTES) return bad(`That PDF is ${(file.size / 1048576).toFixed(1)} MB. Learnify accepts up to 4 MB on Vercel — try splitting the lecture or compressing it.`, 413);
    const buffer = new Uint8Array(await file.arrayBuffer());
    const magic = new TextDecoder().decode(buffer.slice(0, 5));
    if (magic !== "%PDF-") return bad("That file isn't actually a PDF, whatever its name says. Upload a lecture PDF and we'll take it from there.");

    let pages: string[] = []; let totalPages = 0;
    try {
      const pdf = await getDocumentProxy(buffer);
      const result = await extractText(pdf, { mergePages: false });
      totalPages = result.totalPages;
      pages = result.text as string[];
    } catch (e) {
      console.error("[learnify] PDF extraction failed:", e);
      return bad("We couldn't open that PDF — it may be password-protected or damaged. Try re-exporting it from your lecture slides.", 422);
    }
    const text = cleanText(pages.join("\n\n"));
    const words = text.split(/\s+/).filter(Boolean).length;
    if (words < 80) {
      return bad(`We read ${totalPages} page${totalPages === 1 ? "" : "s"} but only found ${words} words of selectable text. This looks like a scanned or image-only PDF, and Learnify doesn't run OCR yet — upload the original slides, or paste the text instead.`, 422);
    }
    const givenTitle = String(form.get("title") ?? "").trim();
    const firstLine = text.split("\n").find((l) => l.trim().length >= 8 && l.trim().length <= 90)?.trim();
    const title = givenTitle || firstLine || file.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ");
    return save(user.id, {
      userId: user.id, title: title.slice(0, 140), fileName: file.name, fileSize: file.size,
      pageCount: totalPages, wordCount: words,
      subject: String(form.get("subject") ?? "").trim() || "Lecture",
      sourceKind: "pdf", extractedText: text,
    });
  }

  /* ---- pasted text or a labelled sample ---- */
  const b = await req.json().catch(() => ({}));
  if (b.kind === "sample") {
    const sample = SAMPLES.find((s) => s.id === b.sampleId);
    if (!sample) return bad("That sample lecture doesn't exist.");
    return save(user.id, {
      userId: user.id, title: sample.title, fileName: `${sample.id}-sample-lecture.pdf`,
      fileSize: sample.pages * 68_000, pageCount: sample.pages,
      wordCount: analyse(sample.text).wordCount, subject: sample.subject,
      sourceKind: "sample", extractedText: sample.text,
    });
  }
  const text = cleanText(String(b.text ?? ""));
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 120) return bad(`That's ${words} words — a little thin to build quizzes from. Paste at least a few paragraphs of the lecture (120+ words).`);
  return save(user.id, {
    userId: user.id,
    title: String(b.title ?? "").trim().slice(0, 140) || "Pasted lecture notes",
    fileName: "pasted-notes.txt", fileSize: new Blob([text]).size,
    pageCount: Math.max(1, Math.ceil(words / 450)), wordCount: words,
    subject: String(b.subject ?? "").trim() || "Lecture",
    sourceKind: "paste", extractedText: text,
  });
}

export async function DELETE(req: Request) {
  const user = await currentUser();
  if (!user) return bad("Please sign in first.", 401);
  const id = Number(new URL(req.url).searchParams.get("id"));
  const deleted = await db.delete(documents)
    .where(and(eq(documents.id, id), eq(documents.userId, user.id))).returning({ id: documents.id });
  if (!deleted.length) return bad("That document isn't in your library.", 404);
  return NextResponse.json({ ok: true });
}
