/**
 * Learnify AI — study material generation.
 *
 * Two engines, one output shape:
 *  1. Google Gemini (server-side only) whenever GEMINI_API_KEY is configured.
 *  2. A built-in extractive engine that builds everything from the actual
 *     sentences of the uploaded lecture. It is labelled honestly in the UI
 *     and is never presented as Gemini output.
 */

export type SummaryContent = {
  headline: string;
  overview: string;
  sections: { title: string; body: string; bullets: string[] }[];
  keyPoints: string[];
  definitions: { term: string; definition: string }[];
  takeaways: string[];
  examTips: string[];
};
export type Mcq = {
  question: string; options: string[]; correctIndex: number;
  explanation: string; topic: string;
};
export type Flashcard = { front: string; back: string; topic: string };
export type ShortQuestion = {
  question: string; answer: string; explanation: string; topic: string; marks: number;
};
export type MaterialKind =
  | "summary_quick" | "summary_detailed" | "summary_exam"
  | "mcqs" | "flashcards" | "short_questions";

/* ------------------------------------------------------------------ */
/* Text analysis                                                       */
/* ------------------------------------------------------------------ */

const STOP = new Set(("every usually extremely together exactly eventually generally particularly really simply actually directly gradually rather quite often always never sometimes the a an and or but if then else when while of at by for with about into through after over between out against during without before under around among is are was were be been being have has had do does did will would shall should can could may might must this that these those it its as to in on from not no so than too very more most other some such only own same also each which who whom what where why how all any both few many much one two first second new used using use uses include includes including called known often may also however therefore thus hence within across per via etc e.g i.e they them their we our you your he she his her there here because since until although rather instead whether either neither both").split(" "));

export function cleanText(raw: string) {
  return raw
    .replace(/\r/g, "")
    .replace(/([a-z])-\n([a-z])/g, "$1$2")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type Sentence = { text: string; index: number; score: number };

export function splitSentences(text: string): string[] {
  const withoutHeadings = text.split("\n").map((line) => {
    const l = line.trim();
    const headingLike = l.length >= 4 && l.length <= 85 && !/[.!?,;]$/.test(l) &&
      l.split(/\s+/).length <= 10 &&
      (/^\d+(\.\d+)*\s+\S/.test(l) || l === l.toUpperCase() ||
        l.split(/\s+/).filter((w) => w.length > 2).every((w) => /^[A-Z0-9]/.test(w) || ["and","of","the","for","in","to"].includes(w.toLowerCase())));
    return headingLike ? "" : line;
  }).join("\n");
  const flat = withoutHeadings.replace(/\n+/g, " ").replace(/\s+/g, " ");
  const parts = flat.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [];
  return parts
    .map((s) => s.trim())
    .filter((s) => {
      const words = s.split(/\s+/).length;
      if (words < 6 || words > 70 || s.length < 35) return false;
      const digits = (s.match(/\d/g) ?? []).length;
      if (digits / s.length > 0.18) return false;
      if (/^(figure|table|page|chapter|references|http)/i.test(s)) return false;
      return /[a-zA-Z]{3}/.test(s);
    });
}

function wordsOf(s: string) {
  return (s.toLowerCase().match(/[a-z][a-z'-]*/g) ?? []).map((w) => w.replace(/'s$/, ""));
}

function titleCase(s: string) {
  return s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

export type Analysis = {
  sentences: Sentence[];
  ranked: Sentence[];
  terms: string[];          // display-case key terms, most important first
  definitions: { term: string; definition: string; sentence: string }[];
  headings: string[];
  wordCount: number;
};

const BAD_TERM_START = /^(it|this|that|these|those|there|they|he|she|we|you|in|on|for|when|if|as|by|to|from|with|however|therefore|each|every|most|many|some|all|any|one|two|three|a|an|the following|an example|for example)$/i;

export function analyse(text: string): Analysis {
  const clean = cleanText(text);
  const rawSentences = splitSentences(clean);
  const freq = new Map<string, number>();
  for (const w of wordsOf(clean)) if (!STOP.has(w) && w.length >= 4) freq.set(w, (freq.get(w) ?? 0) + 1);
  const maxF = Math.max(1, ...freq.values());

  // bigrams that recur are usually real concepts ("context switch", "cell membrane")
  const bigrams = new Map<string, number>();
  for (const s of rawSentences) {
    const w = wordsOf(s);
    for (let i = 0; i < w.length - 1; i++) {
      if (STOP.has(w[i]) || STOP.has(w[i + 1]) || w[i].length < 4 || w[i + 1].length < 4 || w[i].endsWith("ly") || w[i + 1].endsWith("ly")) continue;
      const b = `${w[i]} ${w[i + 1]}`;
      bigrams.set(b, (bigrams.get(b) ?? 0) + 1);
    }
  }

  const sentences: Sentence[] = rawSentences.map((t, index) => {
    const w = wordsOf(t).filter((x) => !STOP.has(x));
    const unique = [...new Set(w)];
    let score = unique.reduce((a, x) => a + (freq.get(x) ?? 0) / maxF, 0) / Math.sqrt(Math.max(1, w.length));
    if (/\b(is|are|refers to|means|defined as|consists of|known as)\b/i.test(t)) score += 0.9;
    if (/\b(important|key|main|essential|critical|primary|must|remember|note that)\b/i.test(t)) score += 0.5;
    score += Math.max(0, 0.6 - index / Math.max(1, rawSentences.length)) * 0.5; // openings carry framing
    if (t.length > 280) score -= 0.4;
    return { text: t, index, score };
  });

  // definitions straight from the lecture
  const definitions: Analysis["definitions"] = [];
  const seenTerms = new Set<string>();
  for (const s of rawSentences) {
    const m =
      s.match(/^(.{2,64}?)\s+(?:is defined as|can be defined as|refers to|is known as|means)\s+(.{15,})$/i) ??
      s.match(/^(.{2,58}?)\s+(?:is|are)\s+((?:a|an|the)\s+.{15,})$/i);
    if (!m) continue;
    let term = m[1].replace(/^(?:a|an|the)\s+/i, "").replace(/^[,;:\s]+|[,;:\s]+$/g, "").trim();
    if (term.includes(",")) term = term.split(",").pop()!.trim();
    const termWords = term.split(/\s+/);
    if (termWords.length > 6 || term.length < 3 || term.length > 60) continue;
    if (BAD_TERM_START.test(term) || /^(it|this|that|they|there|he|she)\b/i.test(term)) continue;
    if (!/^[A-Za-z]/.test(term) || /\d{3,}/.test(term)) continue;
    if (termWords.some((w) => ["which", "that", "because", "when", "if", "but"].includes(w.toLowerCase()))) continue;
    const key = term.toLowerCase();
    if (seenTerms.has(key)) continue;
    seenTerms.add(key);
    definitions.push({ term: titleCase(term), definition: m[2].replace(/\.$/, "").trim(), sentence: s });
    if (definitions.length >= 40) break;
  }

  // capitalised phrases (proper concepts / names)
  const caps = new Map<string, number>();
  for (const s of rawSentences) {
    const body = s.replace(/^\S+\s/, ""); // skip sentence-initial capital
    for (const m of body.matchAll(/\b([A-Z][a-z]{2,}(?:\s+(?:of|the|and|for)\s+|\s+)?(?:[A-Z][a-z]{2,})?)\b/g)) {
      const p = m[1].trim();
      if (p.length >= 4 && !STOP.has(p.toLowerCase())) caps.set(p, (caps.get(p) ?? 0) + 1);
    }
  }

  const termPool = new Map<string, number>();
  const add = (t: string, w: number) => {
    const key = t.toLowerCase();
    if (key.length < 4 || STOP.has(key)) return;
    if (!termPool.has(key) || (termPool.get(key) ?? 0) < w) termPool.set(key, w);
  };
  definitions.forEach((d, i) => add(d.term, 100 - i));
  [...bigrams.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 30)
    .forEach(([t, n]) => add(t, 60 + n * 3));
  [...caps.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 20)
    .forEach(([t, n]) => add(t, 55 + n * 3));
  [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60)
    .forEach(([t, n]) => { if (t.length >= 5) add(t, 20 + (n / maxF) * 30); });

  const display = (lower: string) =>
    definitions.find((d) => d.term.toLowerCase() === lower)?.term ??
    [...caps.keys()].find((c) => c.toLowerCase() === lower) ??
    titleCase(lower);
  const terms = [...termPool.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([t]) => display(t));

  const headings = clean.split("\n").map((l) => l.trim()).filter((l) =>
    l.length >= 8 && l.length <= 80 && !/[.!?]$/.test(l) &&
    l.split(/\s+/).length <= 10 && l.split(/\s+/).length >= 2 && !/[—-]\s*Lecture\s*\d+$/i.test(l) &&
    (/^\d+(\.\d+)*\s/.test(l) || l === titleCase(l.toLowerCase()) || l === l.toUpperCase()),
  ).slice(0, 24);
  // the document's own title is a heading-shaped line, but it isn't a section
  const firstLine = clean.split("\n").find((l) => l.trim())?.trim();
  if (headings.length > 1 && headings[0] === firstLine) headings.shift();

  return {
    sentences,
    ranked: [...sentences].sort((a, b) => b.score - a.score),
    terms, definitions, headings,
    wordCount: clean.split(/\s+/).filter(Boolean).length,
  };
}

/** pick high-scoring sentences that don't just repeat each other */
function pickDiverse(pool: Sentence[], n: number, exclude = new Set<number>()): Sentence[] {
  const out: Sentence[] = [];
  const sets: Set<string>[] = [];
  for (const s of pool) {
    if (out.length >= n) break;
    if (exclude.has(s.index)) continue;
    const set = new Set(wordsOf(s.text).filter((w) => !STOP.has(w)));
    const tooSimilar = sets.some((o) => {
      const inter = [...set].filter((w) => o.has(w)).length;
      return inter / Math.max(1, Math.min(set.size, o.size)) > 0.62;
    });
    if (tooSimilar) continue;
    out.push(s); sets.push(set);
  }
  return out;
}

const byOrder = (a: Sentence, b: Sentence) => a.index - b.index;
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr]; let s = seed * 9301 + 49297;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const containsTerm = (text: string, term: string) => new RegExp(`\\b${esc(term)}\\b`, "i").test(text);

/* ------------------------------------------------------------------ */
/* Built-in extractive generation                                       */
/* ------------------------------------------------------------------ */

export function extractiveSummary(text: string, title: string, mode: "quick" | "detailed" | "exam"): SummaryContent {
  const a = analyse(text);
  const counts = { quick: { over: 3, sections: 3, key: 6, defs: 6 }, detailed: { over: 4, sections: 5, key: 10, defs: 12 }, exam: { over: 3, sections: 4, key: 12, defs: 14 } }[mode];
  const overviewS = pickDiverse(a.ranked, counts.over).sort(byOrder);
  const used = new Set(overviewS.map((s) => s.index));

  // walk the lecture in order so the summary keeps its structure
  const nSec = Math.min(counts.sections, Math.max(2, Math.ceil(a.sentences.length / 9)));
  const per = Math.ceil(a.sentences.length / nSec);
  const sections = Array.from({ length: nSec }, (_, i) => {
    const chunk = a.sentences.slice(i * per, (i + 1) * per);
    const rankedChunk = [...chunk].sort((x, y) => y.score - x.score);
    const main = pickDiverse(rankedChunk, mode === "quick" ? 2 : 3).sort(byOrder);
    const rest = pickDiverse(rankedChunk, mode === "exam" ? 4 : 3, new Set(main.map((s) => s.index))).sort(byOrder);
    const chunkText = chunk.map((s) => s.text).join(" ");
    const chunkTerms = a.terms.filter((t) => containsTerm(chunkText, t)).slice(0, 2);
    const heading = a.headings[i];
    return {
      title: heading && heading.length > 9 ? heading.replace(/^\d+(\.\d+)*\s*/, "")
        : chunkTerms.length ? chunkTerms.join(" and ") : `Part ${i + 1}`,
      body: main.map((s) => s.text).join(" "),
      bullets: rest.map((s) => s.text),
    };
  }).filter((s) => s.body);

  const keyPoints = pickDiverse(a.ranked, counts.key, used).sort(byOrder).map((s) => s.text);
  return {
    headline: mode === "exam" ? `Exam-ready notes for ${title}` : mode === "quick" ? `${title} — the essentials in two minutes` : `A complete walkthrough of ${title}`,
    overview: overviewS.map((s) => s.text).join(" "),
    sections,
    keyPoints,
    definitions: a.definitions.slice(0, counts.defs).map(({ term, definition }) => ({ term, definition: titleCase(definition.slice(0, 1)) + definition.slice(1) })),
    takeaways: a.terms.slice(0, 5).map((t) => {
      const s = a.ranked.find((x) => containsTerm(x.text, t));
      return s ? `${t}: ${s.text}` : t;
    }),
    examTips: mode === "exam"
      ? [
          ...a.definitions.slice(0, 4).map((d) => `Be able to define “${d.term}” in one sentence — it is defined explicitly in the lecture.`),
          `Expect questions that connect ${a.terms.slice(0, 3).join(", ")}, since these concepts recur throughout the material.`,
          "Revise with the flashcards first, then test yourself with a timed quiz from this same document.",
        ]
      : a.definitions.slice(0, 3).map((d) => `Likely definition question: ${d.term}.`),
  };
}

export function extractiveMcqs(text: string, count: number): Mcq[] {
  const a = analyse(text);
  const out: Mcq[] = [];
  const usedSentences = new Set<number>();

  // 1) definition questions where the lecture defines things explicitly
  const defQuota = a.definitions.length >= 4 ? Math.min(a.definitions.length, Math.ceil(count * 0.4)) : 0;
  const usedTopics = new Set<string>();
  for (let k = 0; k < defQuota; k++) {
    const i = Math.floor((k * a.definitions.length) / defQuota);
    const d = a.definitions[i];
    usedTopics.add(d.term.toLowerCase());
    const wrong = seededShuffle(a.definitions.filter((_, j) => j !== i), i + 7).slice(0, 3);
    if (wrong.length < 3) break;
    const shorten = (s: string) => (s.length > 190 ? s.slice(0, 187).trimEnd() + "…" : s);
    const correct = shorten(titleCase(d.definition.slice(0, 1)) + d.definition.slice(1));
    const options = seededShuffle([correct, ...wrong.map((w) => shorten(titleCase(w.definition.slice(0, 1)) + w.definition.slice(1)))], i * 13 + 5);
    out.push({
      question: `According to the lecture, which statement best describes ${d.term}?`,
      options, correctIndex: options.indexOf(correct),
      explanation: `The lecture states: “${d.sentence}”`, topic: d.term,
    });
    const idx = a.sentences.findIndex((s) => s.text === d.sentence);
    if (idx >= 0) usedSentences.add(idx);
  }

  // 2) cloze questions built from the most important remaining sentences
  for (const s of a.ranked) {
    if (out.length >= count) break;
    if (usedSentences.has(s.index) || s.text.length < 80 || s.text.length > 300) continue;
    const candidates = a.terms.filter((t) => t.length >= 5 && !usedTopics.has(t.toLowerCase()) && (s.text.match(new RegExp(`\\b${esc(t)}\\b`, "gi")) ?? []).length === 1);
    const term = candidates.sort((x, y) => y.length - x.length)[0];
    if (!term) continue;
    const multi = term.includes(" ");
    const defTerms = a.definitions.map((d) => d.term);
    const pool = [...defTerms, ...a.terms.filter((t) => !defTerms.some((d) => d.toLowerCase() === t.toLowerCase()))];
    const eligible = (t: string) => t.toLowerCase() !== term.toLowerCase() && !containsTerm(s.text, t) && t.length >= 5;
    let distractors = pool.filter((t) => eligible(t) && t.includes(" ") === multi);
    if (distractors.length < 3) distractors = pool.filter(eligible);
    distractors = seededShuffle(distractors.slice(0, 16), s.index + 31).slice(0, 3);
    if (distractors.length < 3) continue;
    const blanked = s.text.replace(new RegExp(`\\b${esc(term)}\\b`, "i"), "________");
    if (!blanked.includes("________")) continue;
    const options = seededShuffle([term, ...distractors], s.index * 17 + 3);
    const prompts = [
      "Which term correctly completes this statement from the lecture?",
      "Fill in the blank, using the terminology of this lecture:",
      "Which concept is missing from this sentence?",
    ];
    out.push({
      question: `${prompts[out.length % prompts.length]}\n“${blanked}”`,
      options, correctIndex: options.indexOf(term),
      explanation: `The original sentence reads: “${s.text}”`, topic: term,
    });
    usedSentences.add(s.index);
    usedTopics.add(term.toLowerCase());
  }
  return seededShuffle(out, 42).slice(0, count);
}

export function extractiveFlashcards(text: string, count: number): Flashcard[] {
  const a = analyse(text);
  const cards: Flashcard[] = [];
  const used = new Set<string>();
  for (const d of a.definitions) {
    if (cards.length >= count) break;
    const support = a.ranked.find((s) => s.text !== d.sentence && containsTerm(s.text, d.term));
    cards.push({
      front: `What is ${d.term}?`,
      back: support ? `${d.sentence} ${support.text}` : d.sentence,
      topic: d.term,
    });
    used.add(d.term.toLowerCase());
  }
  for (const t of a.terms) {
    if (cards.length >= count) break;
    if (used.has(t.toLowerCase()) || t.length < 5) continue;
    const hits = a.ranked.filter((s) => containsTerm(s.text, t)).slice(0, 2);
    if (!hits.length) continue;
    cards.push({
      front: `What should you remember about “${t}” from this lecture?`,
      back: hits.sort(byOrder).map((s) => s.text).join(" "),
      topic: t,
    });
    used.add(t.toLowerCase());
  }
  return cards;
}

export function extractiveShortQuestions(text: string, count: number): ShortQuestion[] {
  const a = analyse(text);
  const out: ShortQuestion[] = [];
  const used = new Set<string>();
  const supportFor = (term: string, exclude?: string) =>
    a.ranked.filter((s) => s.text !== exclude && containsTerm(s.text, term)).slice(0, 2).sort(byOrder);

  for (const d of a.definitions) {
    if (out.length >= count) break;
    const sup = supportFor(d.term, d.sentence);
    out.push({
      question: `Define ${d.term} and explain why it matters in this lecture.`,
      answer: [d.sentence, ...sup.map((s) => s.text)].join(" "),
      explanation: `A strong answer gives the definition first${sup.length ? ", then adds the supporting detail the lecture provides" : ""}.`,
      topic: d.term, marks: sup.length >= 2 ? 5 : 3,
    });
    used.add(d.term.toLowerCase());
  }
  const stems = [
    (t: string) => `Explain the role of ${t} as described in this lecture.`,
    (t: string) => `Discuss what the lecture says about ${t}, with supporting detail.`,
    (t: string) => `Why is ${t} important here? Answer using the lecture's own reasoning.`,
  ];
  for (const t of a.terms) {
    if (out.length >= count) break;
    if (used.has(t.toLowerCase()) || t.length < 5) continue;
    const sup = supportFor(t);
    if (!sup.length) continue;
    out.push({
      question: stems[out.length % stems.length](t),
      answer: sup.map((s) => s.text).join(" "),
      explanation: "Marks come from using the lecture's terminology accurately rather than general knowledge.",
      topic: t, marks: 5,
    });
    used.add(t.toLowerCase());
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Google Gemini (used automatically when GEMINI_API_KEY is set)       */
/* ------------------------------------------------------------------ */

const GROUNDING = `You are Learnify AI, a careful study assistant for university students.
Use ONLY the lecture text provided. Never invent facts, examples, numbers or names that are not in it.
Preserve the lecture's technical terminology exactly. Write in clear, simple language a student revising the night before an exam can follow.
Return valid JSON only — no markdown fences, no commentary.`;

/** Large lectures are sampled evenly across their length rather than truncated at page one. */
function chunkForPrompt(text: string, budget = 52000) {
  if (text.length <= budget) return text;
  const chunks = 6; const size = Math.floor(budget / chunks);
  return Array.from({ length: chunks }, (_, i) => {
    const start = Math.floor((text.length - size) * (i / (chunks - 1)));
    return `--- excerpt ${i + 1} of ${chunks} ---\n${text.slice(start, start + size)}`;
  }).join("\n\n");
}

function promptFor(kind: MaterialKind, title: string, count: number, text: string) {
  const body = `\n\nLECTURE TITLE: ${title}\n\nLECTURE TEXT:\n${chunkForPrompt(text)}`;
  if (kind.startsWith("summary")) {
    const mode = kind === "summary_quick" ? "a two-minute quick summary: 3 sections, tight writing"
      : kind === "summary_exam" ? "exam preparation notes: 4-5 sections, emphasis on definitions, distinctions and things examiners ask about"
      : "a detailed summary that follows the lecture's own structure topic by topic, 5-7 sections";
    return `${GROUNDING}\nCreate ${mode}.\nJSON shape: {"headline":string,"overview":string,"sections":[{"title":string,"body":string,"bullets":[string]}],"keyPoints":[string],"definitions":[{"term":string,"definition":string}],"takeaways":[string],"examTips":[string]}${body}`;
  }
  if (kind === "mcqs") return `${GROUNDING}\nWrite exactly ${count} multiple-choice questions that test understanding of this lecture, not general knowledge. Each has exactly four plausible options and one correct answer. Vary the position of the correct answer.\nJSON shape: {"questions":[{"question":string,"options":[string,string,string,string],"correct_answer":string,"explanation":string,"topic":string}]}\n"correct_answer" must match one of the options exactly.${body}`;
  if (kind === "flashcards") return `${GROUNDING}\nCreate exactly ${count} flashcards covering the concepts a student is most likely to be examined on. The front is a question or concept, the back is a concise answer of one to three sentences.\nJSON shape: {"cards":[{"front":string,"back":string,"topic":string}]}${body}`;
  return `${GROUNDING}\nWrite exactly ${count} short-answer exam questions with model answers drawn from this lecture, plus a brief note on what earns marks.\nJSON shape: {"questions":[{"question":string,"answer":string,"explanation":string,"topic":string,"marks":number}]}${body}`;
}

async function callGemini(prompt: string): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not configured");
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(90_000),
    },
  );
  if (!res.ok) throw new Error(`Gemini responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const raw = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  return JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim());
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const str = (v: Any, fallback = "") => (typeof v === "string" && v.trim() ? v.trim() : fallback);
const arr = (v: Any): Any[] => (Array.isArray(v) ? v : []);

/** Validate and normalise whatever the model returned before a student ever sees it. */
function validate(kind: MaterialKind, data: Any, count: number): Any {
  if (kind.startsWith("summary")) {
    const sections = arr(data.sections).map((s) => ({ title: str(s.title, "Section"), body: str(s.body), bullets: arr(s.bullets).map((b) => str(b)).filter(Boolean) })).filter((s) => s.body);
    if (!str(data.overview) || sections.length < 2) throw new Error("Gemini summary was incomplete");
    return {
      headline: str(data.headline, "Lecture summary"), overview: str(data.overview), sections,
      keyPoints: arr(data.keyPoints).map((s) => str(s)).filter(Boolean),
      definitions: arr(data.definitions).map((d) => ({ term: str(d.term), definition: str(d.definition) })).filter((d) => d.term && d.definition),
      takeaways: arr(data.takeaways).map((s) => str(s)).filter(Boolean),
      examTips: arr(data.examTips).map((s) => str(s)).filter(Boolean),
    } satisfies SummaryContent;
  }
  if (kind === "mcqs") {
    const questions: Mcq[] = arr(data.questions).flatMap((q) => {
      const options = arr(q.options).map((o) => str(o)).filter(Boolean);
      if (!str(q.question) || options.length !== 4 || new Set(options).size !== 4) return [];
      let correctIndex = options.indexOf(str(q.correct_answer));
      if (correctIndex < 0) correctIndex = options.findIndex((o) => o.toLowerCase() === str(q.correct_answer).toLowerCase());
      if (correctIndex < 0) return [];
      return [{ question: str(q.question), options, correctIndex, explanation: str(q.explanation), topic: str(q.topic, "Lecture") }];
    }).slice(0, count);
    if (questions.length < Math.min(3, count)) throw new Error("Gemini returned too few valid MCQs");
    return { questions };
  }
  if (kind === "flashcards") {
    const cards = arr(data.cards).map((c) => ({ front: str(c.front), back: str(c.back), topic: str(c.topic, "Concept") })).filter((c) => c.front && c.back).slice(0, count);
    if (cards.length < 3) throw new Error("Gemini returned too few flashcards");
    return { cards };
  }
  const questions = arr(data.questions).map((q) => ({
    question: str(q.question), answer: str(q.answer), explanation: str(q.explanation),
    topic: str(q.topic, "Lecture"), marks: Number(q.marks) > 0 ? Number(q.marks) : 5,
  })).filter((q) => q.question && q.answer).slice(0, count);
  if (questions.length < 3) throw new Error("Gemini returned too few short questions");
  return { questions };
}

export async function generateMaterial(kind: MaterialKind, text: string, title: string, count: number) {
  if (process.env.GEMINI_API_KEY) {
    try {
      const data = await callGemini(promptFor(kind, title, count, text));
      return { content: validate(kind, data, count), engine: "gemini" as const, notice: null as string | null };
    } catch (e) {
      console.error("[learnify] Gemini generation failed, using built-in engine:", e);
      return { content: builtIn(kind, text, title, count), engine: "built-in" as const, notice: "Gemini couldn't be reached just now, so Learnify's built-in study engine generated this from your lecture instead." };
    }
  }
  return { content: builtIn(kind, text, title, count), engine: "built-in" as const, notice: null };
}

function builtIn(kind: MaterialKind, text: string, title: string, count: number) {
  if (kind === "summary_quick") return extractiveSummary(text, title, "quick");
  if (kind === "summary_detailed") return extractiveSummary(text, title, "detailed");
  if (kind === "summary_exam") return extractiveSummary(text, title, "exam");
  if (kind === "mcqs") return { questions: extractiveMcqs(text, count) };
  if (kind === "flashcards") return { cards: extractiveFlashcards(text, count) };
  return { questions: extractiveShortQuestions(text, count) };
}

export const geminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);
