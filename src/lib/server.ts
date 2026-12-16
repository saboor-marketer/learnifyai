import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities, documents, materials, quizAttempts, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { SAMPLES } from "@/lib/samples";
import { analyse, extractiveFlashcards, extractiveMcqs, extractiveShortQuestions, extractiveSummary } from "@/lib/study-engine";

export async function logActivity(userId: number, kind: string, label: string, documentId?: number) {
  await db.insert(activities).values({ userId, kind, label, documentId: documentId ?? null });
}

const daysAgo = (n: number) => new Date(Date.now() - n * 864e5);

/**
 * The one-click demo: a real account holding three labelled sample lectures,
 * with materials produced by actually running the study engine over their text.
 */
export async function ensureDemoUser() {
  const email = "demo@learnify.app";
  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    [user] = await db.insert(users).values({
      fullName: "Amina Rahman", email, passwordHash: hashPassword(Math.random().toString(36) + "9x"),
      university: "Northbridge University", fieldOfStudy: "Computer Science, Year 3",
    }).returning();
  }
  const existing = await db.select({ id: documents.id }).from(documents).where(eq(documents.userId, user.id));
  if (existing.length) return user;

  const plan = [
    { sample: SAMPLES[0], days: 1, make: ["summary_detailed", "summary_exam", "mcqs", "flashcards", "short_questions"] },
    { sample: SAMPLES[1], days: 4, make: ["summary_quick", "mcqs", "flashcards"] },
    { sample: SAMPLES[2], days: 9, make: ["summary_detailed", "short_questions"] },
  ] as const;

  for (const { sample, days, make } of plan) {
    const [doc] = await db.insert(documents).values({
      userId: user.id, title: sample.title, fileName: `${sample.id}-sample-lecture.pdf`,
      fileSize: sample.pages * 68_000, pageCount: sample.pages,
      wordCount: analyse(sample.text).wordCount, subject: sample.subject,
      sourceKind: "sample", extractedText: sample.text, createdAt: daysAgo(days),
    }).returning();

    for (const type of make) {
      const content =
        type === "summary_quick" ? extractiveSummary(sample.text, sample.title, "quick")
        : type === "summary_detailed" ? extractiveSummary(sample.text, sample.title, "detailed")
        : type === "summary_exam" ? extractiveSummary(sample.text, sample.title, "exam")
        : type === "mcqs" ? { questions: extractiveMcqs(sample.text, 10) }
        : type === "flashcards" ? { cards: extractiveFlashcards(sample.text, 12) }
        : { questions: extractiveShortQuestions(sample.text, 8) };
      await db.insert(materials).values({
        documentId: doc.id, userId: user.id, type, title: sample.title,
        content, engine: "built-in", createdAt: daysAgo(days), updatedAt: daysAgo(days),
      });
    }
    await db.insert(activities).values([
      { userId: user.id, kind: "upload", label: `Added “${sample.title}”`, documentId: doc.id, createdAt: daysAgo(days) },
      { userId: user.id, kind: "summary", label: `Generated study materials for ${sample.subject}`, documentId: doc.id, createdAt: daysAgo(days) },
    ]);

    if (make.includes("mcqs" as never)) {
      const questions = extractiveMcqs(sample.text, 10);
      const wrongAt = new Set(days === 1 ? [2, 6] : [1, 4, 7, 9]);
      const answers = questions.map((q, i) => ({
        question: q.question, options: q.options, correctIndex: q.correctIndex,
        chosenIndex: wrongAt.has(i) ? (q.correctIndex + 1) % q.options.length : q.correctIndex,
        explanation: q.explanation, topic: q.topic,
      }));
      const correct = answers.filter((a) => a.chosenIndex === a.correctIndex).length;
      await db.insert(quizAttempts).values({
        userId: user.id, documentId: doc.id, totalQuestions: questions.length,
        correctAnswers: correct, incorrectAnswers: questions.length - correct,
        percentage: Math.round((correct / questions.length) * 100),
        durationSec: days === 1 ? 412 : 538, answers, completedAt: daysAgo(days === 1 ? 0 : days - 1),
      });
      await db.insert(activities).values({
        userId: user.id, kind: "quiz", documentId: doc.id,
        label: `Scored ${Math.round((correct / questions.length) * 100)}% on a ${sample.subject} quiz`,
        createdAt: daysAgo(days === 1 ? 0 : days - 1),
      });
    }
  }
  return user;
}
