import type { Flashcard, Mcq, ShortQuestion, SummaryContent } from "@/lib/study-engine";

/** Real, downloadable PDFs with a Learnify header and page numbers. */
async function writer(title: string, kind: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 56;
  let y = 0; let page = 0;

  const header = () => {
    page += 1;
    doc.setFillColor(20, 33, 61); doc.rect(0, 0, W, 58, "F");
    doc.setFillColor(37, 99, 235); doc.roundedRect(M, 17, 24, 24, 6, 6, "F");
    doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(13);
    doc.text("L", M + 12, 34, { align: "center" });
    doc.setFontSize(12); doc.text("Learnify AI", M + 34, 34);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(170, 185, 215);
    doc.text(`${kind}   ·   page ${page}`, W - M, 34, { align: "right" });
    y = 96;
  };
  const need = (h: number) => { if (y + h > H - 56) { doc.addPage(); header(); } };
  const text = (s: string, size = 11, bold = false, color: [number, number, number] = [30, 41, 59], gap = 8, indent = 0) => {
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(s ?? ""), W - M * 2 - indent) as string[];
    for (const line of lines) { need(size * 1.5); doc.text(line, M + indent, y); y += size * 1.5; }
    y += gap;
  };
  header();
  text(title, 20, true, [20, 33, 61], 4);
  text(new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }), 9.5, false, [100, 116, 139], 16);
  return {
    text, need,
    heading: (s: string) => { need(44); y += 8; text(s, 13.5, true, [37, 99, 235], 6); },
    bullet: (s: string) => { need(18); doc.setFillColor(124, 58, 237); doc.circle(M + 4, y - 3.5, 2.2, "F"); text(s, 11, false, [30, 41, 59], 5, 16); },
    save: (name: string) => doc.save(name),
  };
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "lecture";

export async function exportSummary(title: string, c: SummaryContent, label: string) {
  const w = await writer(title, label);
  w.text(c.headline, 11.5, true, [124, 58, 237], 10);
  w.text(c.overview, 11.5);
  for (const s of c.sections) { w.heading(s.title); w.text(s.body); s.bullets.forEach((b) => w.bullet(b)); }
  if (c.keyPoints.length) { w.heading("Key points"); c.keyPoints.forEach((k) => w.bullet(k)); }
  if (c.definitions.length) { w.heading("Definitions to know"); c.definitions.forEach((d) => w.text(`${d.term} — ${d.definition}`, 11, false, [30, 41, 59], 6)); }
  if (c.examTips.length) { w.heading("Exam focus"); c.examTips.forEach((t) => w.bullet(t)); }
  w.save(`${slug(title)}-${slug(label)}.pdf`);
}

export async function exportMcqs(title: string, qs: Mcq[], withAnswers = true) {
  const w = await writer(title, withAnswers ? "MCQs with answers" : "Practice test");
  qs.forEach((q, i) => {
    w.heading(`Question ${i + 1}  ·  ${q.topic}`);
    w.text(q.question, 11.5, true, [20, 33, 61], 8);
    q.options.forEach((o, j) => w.text(`${"ABCD"[j]}.   ${o}`, 11, false, [30, 41, 59], 4, 14));
    if (withAnswers) {
      w.text(`Correct answer: ${"ABCD"[q.correctIndex]}`, 11, true, [5, 122, 85], 3);
      w.text(q.explanation, 10.5, false, [100, 116, 139], 10);
    }
  });
  w.save(`${slug(title)}-${withAnswers ? "mcqs" : "practice-test"}.pdf`);
}

export async function exportShort(title: string, qs: ShortQuestion[]) {
  const w = await writer(title, "Short-answer questions");
  qs.forEach((q, i) => {
    w.heading(`Q${i + 1}  ·  ${q.topic}  ·  ${q.marks} marks`);
    w.text(q.question, 11.5, true, [20, 33, 61], 6);
    w.text(q.answer);
    if (q.explanation) w.text(q.explanation, 10.5, false, [100, 116, 139], 10);
  });
  w.save(`${slug(title)}-short-questions.pdf`);
}

export async function exportCards(title: string, cards: Flashcard[]) {
  const w = await writer(title, "Flashcards");
  cards.forEach((c, i) => {
    w.heading(`Card ${i + 1}  ·  ${c.topic}`);
    w.text(c.front, 11.5, true, [20, 33, 61], 5);
    w.text(c.back, 11, false, [30, 41, 59], 12);
  });
  w.save(`${slug(title)}-flashcards.pdf`);
}
