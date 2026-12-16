"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpenCheck, Check, ChevronDown, CircleCheck, Clock3, Download,
  Eye, EyeOff, FileText, Flag, Layers, LayoutDashboard, ListChecks, NotebookPen, PenLine,
  Play, RefreshCw, RotateCcw, Save, Shuffle, Sparkles, Target, Timer, Trophy, X, Zap,
} from "lucide-react";
import type { Flashcard, Mcq, ShortQuestion, SummaryContent } from "@/lib/study-engine";
import { exportCards, exportMcqs, exportShort, exportSummary } from "@/lib/export";
import {
  api, clock, cover, Empty, EngineBadge, fmtDate, fmtSize, Generating, post, Spinner,
  type Attempt, type DocItem, type Material,
} from "./shared";

export type Tab = "overview" | "summary" | "notes" | "mcqs" | "quiz" | "flashcards" | "short";
type Detail = {
  document: DocItem; materials: Material[]; attempts: Attempt[];
  progress: { materialId: number; cardKey: string; status: string }[]; note: string;
  analysis: { terms: string[]; definitions: { term: string; definition: string }[]; sentences: number; headings: string[] };
};

const TABS: { id: Tab; label: string; icon: typeof Eye }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "summary", label: "AI Summary", icon: NotebookPen },
  { id: "notes", label: "Important Notes", icon: Target },
  { id: "mcqs", label: "MCQs", icon: ListChecks },
  { id: "quiz", label: "Interactive Quiz", icon: Play },
  { id: "flashcards", label: "Flashcards", icon: Layers },
  { id: "short", label: "Short Questions", icon: PenLine },
];

function QuestionText({ text, className = "" }: { text: string; className?: string }) {
  const [head, ...rest] = text.split("\n");
  return (
    <div className={className}>
      <p className="display font-semibold text-[#14213D]">{head}</p>
      {rest.length > 0 && <p className="mt-2 rounded-xl bg-slate-50 px-4 py-3 text-[15px] leading-relaxed text-slate-700 italic">{rest.join("\n")}</p>}
    </div>
  );
}

export function Workspace({ docId, initialTab, onBack, notify, refresh }: {
  docId: number; initialTab: Tab; onBack: () => void; notify: (m: string) => void; refresh: () => void;
}) {
  const [data, setData] = useState<Detail | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setData(await api<Detail>(`/api/documents/${docId}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't load that document."); }
  }, [docId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setTab(initialTab); }, [initialTab, docId]);

  const generate = useCallback(async (type: string, count = 10) => {
    setBusy(type); setError("");
    try {
      const r = await post<{ material: Material; notice: string | null; made: number | null; requested: number }>("/api/generate", { documentId: docId, type, count });
      setData((d) => d ? { ...d, materials: [r.material, ...d.materials.filter((m) => m.type !== type)] } : d);
      refresh();
      notify(r.notice ?? (r.made && r.made < r.requested
        ? `Made ${r.made} — this lecture doesn't hold ${r.requested} distinct concepts, and padding it out would mean inventing some.`
        : "Ready. It's saved to your library too."));
      return r.material;
    } catch (e) { setError(e instanceof Error ? e.message : "Generation failed."); return null; }
    finally { setBusy(""); }
  }, [docId, notify, refresh]);

  if (error && !data) return <Empty icon={<FileText size={24} />} title="This document didn't load" body={error} action={<button className="btn-primary" onClick={onBack}>Back to library</button>} />;
  if (!data) return <div className="space-y-4"><div className="skeleton h-40 !rounded-3xl" /><div className="skeleton h-12" /><div className="skeleton h-72 !rounded-3xl" /></div>;

  const doc = data.document;
  const get = (t: string) => data.materials.find((m) => m.type === t);
  const [a, b] = cover(doc.subject + doc.title);

  return (
    <div className="rise">
      <button onClick={onBack} className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#14213D]">
        <ArrowLeft size={16} /> My library
      </button>

      <div className="relative overflow-hidden rounded-[24px] px-6 py-7 text-white sm:px-8" style={{ background: `linear-gradient(120deg, ${a}, ${b})` }}>
        <div className="dotgrid absolute inset-0 opacity-50" />
        <div className="absolute -top-16 -right-8 h-52 w-52 rounded-full border-[22px] border-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-black tracking-widest uppercase">{doc.subject}</span>
              {doc.sourceKind === "sample" && <span className="rounded-full bg-amber-300 px-3 py-1 text-[11px] font-black tracking-widest text-amber-950 uppercase">Sample lecture</span>}
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white/70"><CircleCheck size={13} /> Text extracted</span>
            </div>
            <h1 className="mt-3.5 text-2xl leading-tight font-bold tracking-tight sm:text-[32px]">{doc.title}</h1>
            <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-medium text-white/75">
              <span>{doc.fileName}</span><span>{doc.pageCount} pages</span>
              <span>{doc.wordCount.toLocaleString()} words</span><span>{fmtSize(doc.fileSize)}</span>
              <span>Added {fmtDate(doc.createdAt)}</span>
            </p>
          </div>
          <div className="flex gap-2.5">
            {[[data.analysis.definitions.length, "definitions"], [data.materials.length, "materials"],
              [data.attempts[0] ? `${Math.round(data.attempts[0].percentage)}%` : "—", "last quiz"]].map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-white/12 px-4 py-3 text-center backdrop-blur">
                <p className="display text-xl font-bold">{n}</p>
                <p className="text-[10px] font-bold tracking-widest text-white/65 uppercase">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="no-scrollbar sticky top-[108px] lg:top-[64px] z-20 -mx-1 mt-5 flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-sm backdrop-blur">
        {TABS.map((t) => {
          const has = t.id === "summary" ? data.materials.some((m) => m.type.startsWith("summary"))
            : t.id === "mcqs" || t.id === "quiz" ? Boolean(get("mcqs"))
            : t.id === "flashcards" ? Boolean(get("flashcards"))
            : t.id === "short" ? Boolean(get("short_questions")) : false;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-[13.5px] font-bold whitespace-nowrap transition ${
                tab === t.id ? "bg-[#14213D] text-white shadow" : "text-slate-500 hover:bg-slate-100 hover:text-[#14213D]"}`}>
              <t.icon size={16} className={tab === t.id ? "text-violet-300" : ""} /> {t.label}
              {has && <span className={`h-1.5 w-1.5 rounded-full ${tab === t.id ? "bg-emerald-400" : "bg-emerald-500"}`} />}
            </button>
          );
        })}
      </div>

      {error && <p className="pop mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</p>}

      <div className="mt-6">
        {tab === "overview" && <Overview data={data} go={setTab} generate={generate} busy={busy} />}
        {tab === "summary" && <Summary doc={doc} get={get} generate={generate} busy={busy} go={setTab} />}
        {tab === "notes" && <Notes data={data} get={get} notify={notify} go={setTab} />}
        {tab === "mcqs" && <Mcqs doc={doc} material={get("mcqs")} generate={generate} busy={busy} go={setTab} />}
        {tab === "quiz" && <Quiz doc={doc} material={get("mcqs")} generate={generate} busy={busy} go={setTab} onSaved={() => { load(); refresh(); }} />}
        {tab === "flashcards" && <Cards doc={doc} material={get("flashcards")} progress={data.progress} generate={generate} busy={busy} />}
        {tab === "short" && <Short doc={doc} material={get("short_questions")} generate={generate} busy={busy} />}
      </div>
    </div>
  );
}

type Gen = (type: string, count?: number) => Promise<Material | null>;

function GenerateCard({ icon, title, body, children }: { icon: React.ReactNode; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="card-x relative overflow-hidden p-8 text-center sm:p-12">
      <div className="dotgrid-dark absolute inset-0 opacity-50" />
      <div className="relative">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-[20px] bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-white shadow-lg">{icon}</span>
        <h3 className="mt-6 text-xl font-semibold text-[#14213D]">{title}</h3>
        <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-slate-500">{body}</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">{children}</div>
      </div>
    </div>
  );
}

function CountPicker({ value, set, options }: { value: number; set: (n: number) => void; options: number[] }) {
  return (
    <span className="flex gap-1 rounded-xl bg-slate-100 p-1">
      {options.map((n) => (
        <button key={n} onClick={() => set(n)} className={`rounded-lg px-3.5 py-2 text-sm font-bold transition ${value === n ? "bg-white text-[#14213D] shadow-sm" : "text-slate-500 hover:text-[#14213D]"}`}>{n}</button>
      ))}
    </span>
  );
}

/* ------------------------------- overview ------------------------------- */

function Overview({ data, go, generate, busy }: { data: Detail; go: (t: Tab) => void; generate: Gen; busy: string }) {
  const [full, setFull] = useState(false);
  const doc = data.document;
  const has = (t: string) => data.materials.some((m) => m.type === t);
  const tools: { tab: Tab; type: string; count: number; icon: typeof Eye; c: string; t: string; b: string; done: boolean }[] = [
    { tab: "summary", type: "summary_detailed", count: 10, icon: NotebookPen, c: "#2563EB", t: "AI Summary", b: "Quick, detailed or exam notes", done: data.materials.some((m) => m.type.startsWith("summary")) },
    { tab: "mcqs", type: "mcqs", count: 10, icon: ListChecks, c: "#7C3AED", t: "MCQs", b: "Four options, explained answers", done: has("mcqs") },
    { tab: "flashcards", type: "flashcards", count: 12, icon: Layers, c: "#D97706", t: "Flashcards", b: "Flip, shuffle, revision pile", done: has("flashcards") },
    { tab: "short", type: "short_questions", count: 8, icon: PenLine, c: "#059669", t: "Short questions", b: "Model answers with marks", done: has("short_questions") },
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
      <div className="space-y-6">
        <section>
          <h2 className="mb-4 text-lg font-semibold text-[#14213D]">Study materials</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {tools.map((t) => (
              <div key={t.t} className="card-x group p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-start justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl text-white" style={{ background: t.c }}><t.icon size={20} /></span>
                  {t.done
                    ? <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700"><Check size={12} /> Ready</span>
                    : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">Not made yet</span>}
                </div>
                <h3 className="mt-4 font-semibold text-[#14213D]">{t.t}</h3>
                <p className="mt-1 text-sm text-slate-500">{t.b}</p>
                {t.done ? (
                  <button onClick={() => go(t.tab)} className="mt-4 flex items-center gap-1.5 text-sm font-bold text-[#2563EB] hover:gap-2.5">Open <ArrowRight size={15} /></button>
                ) : (
                  <button disabled={Boolean(busy)} onClick={async () => { if (await generate(t.type, t.count)) go(t.tab); }}
                    className="mt-4 flex items-center gap-1.5 text-sm font-bold text-[#7C3AED]">
                    {busy === t.type ? <Spinner label="Generating…" /> : <><Sparkles size={15} /> Generate now</>}
                  </button>
                )}
              </div>
            ))}
          </div>
          <button onClick={() => go("quiz")} className="mt-4 flex w-full items-center gap-4 rounded-[20px] bg-[#14213D] p-5 text-left text-white transition hover:bg-[#1B2C50]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#7C3AED]"><Play size={20} /></span>
            <span className="min-w-0 flex-1">
              <b className="display block">Sit an interactive quiz</b>
              <span className="text-sm text-white/65">{data.attempts.length ? `You've attempted this ${data.attempts.length} time${data.attempts.length > 1 ? "s" : ""} — best score ${Math.round(Math.max(...data.attempts.map((a) => a.percentage)))}%.` : "Reading again isn't the same as being tested. Ten questions, instant scoring."}</span>
            </span>
            <ArrowRight size={19} className="shrink-0 text-white/50" />
          </button>
        </section>

        <section className="card-x p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-[#14213D]">Extracted text</h2>
            <span className="text-xs font-semibold text-slate-400">{data.analysis.sentences} sentences · {doc.wordCount.toLocaleString()} words</span>
          </div>
          <p className={`nice-scroll mt-4 text-sm leading-[1.85] whitespace-pre-wrap text-slate-600 ${full ? "max-h-[480px] overflow-y-auto pr-2" : "line-clamp-6"}`}>
            {doc.extractedText}
          </p>
          <button onClick={() => setFull(!full)} className="mt-4 flex items-center gap-1.5 text-sm font-bold text-[#2563EB]">
            {full ? "Show less" : "Read everything Learnify extracted"} <ChevronDown size={15} className={full ? "rotate-180 transition" : "transition"} />
          </button>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="card-x p-6">
          <h2 className="text-[15px] font-semibold text-[#14213D]">Key concepts found</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.analysis.terms.map((t) => <span key={t} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12.5px] font-semibold text-slate-700">{t}</span>)}
          </div>
          {data.analysis.headings.length > 0 && (
            <>
              <h2 className="mt-7 text-[15px] font-semibold text-[#14213D]">Lecture structure</h2>
              <ol className="mt-3.5 space-y-2.5">
                {data.analysis.headings.slice(0, 8).map((h, i) => (
                  <li key={h + i} className="flex gap-3 text-sm text-slate-600">
                    <span className="display grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-blue-50 text-[11px] font-bold text-[#2563EB]">{i + 1}</span>
                    {h.replace(/^\d+(\.\d+)*\s*/, "")}
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>

        <section className="card-x p-6">
          <h2 className="text-[15px] font-semibold text-[#14213D]">Quiz history</h2>
          {data.attempts.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-500">No attempts yet on this lecture. Your first score usually isn&apos;t the point — the second one is.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.attempts.slice(0, 5).map((a) => (
                <div key={a.id} className="flex items-center gap-3.5">
                  <span className={`display grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-sm font-bold ${a.percentage >= 75 ? "bg-emerald-50 text-emerald-700" : a.percentage >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>
                    {Math.round(a.percentage)}%
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#14213D]">{a.correctAnswers} of {a.totalQuestions} correct</p>
                    <p className="text-xs text-slate-400">{fmtDate(a.completedAt)} · took {clock(a.durationSec)}</p>
                  </div>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${a.percentage}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}

/* -------------------------------- summary ------------------------------- */

const MODES = [
  { type: "summary_quick", label: "Quick summary", icon: Zap, blurb: "Two minutes, just the essentials" },
  { type: "summary_detailed", label: "Detailed summary", icon: BookOpenCheck, blurb: "Topic by topic, properly explained" },
  { type: "summary_exam", label: "Exam preparation notes", icon: Target, blurb: "Definitions and likely questions" },
];

function Summary({ doc, get, generate, busy, go }: { doc: DocItem; get: (t: string) => Material | undefined; generate: Gen; busy: string; go: (t: Tab) => void }) {
  const [mode, setMode] = useState(() => (get("summary_detailed") ? "summary_detailed" : get("summary_quick") ? "summary_quick" : get("summary_exam") ? "summary_exam" : "summary_detailed"));
  const material = get(mode);
  const c = material?.content as SummaryContent | undefined;
  const meta = MODES.find((m) => m.type === mode)!;

  return (
    <div>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {MODES.map((m) => (
          <button key={m.type} onClick={() => setMode(m.type)}
            className={`rounded-2xl border-[1.5px] p-4 text-left transition ${mode === m.type ? "border-[#2563EB] bg-blue-50/70 shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
            <span className="flex items-center justify-between">
              <m.icon size={19} className={mode === m.type ? "text-[#2563EB]" : "text-slate-400"} />
              {get(m.type) && <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600"><Check size={12} /> Saved</span>}
            </span>
            <b className="display mt-2.5 block text-[15px] text-[#14213D]">{m.label}</b>
            <span className="mt-0.5 block text-[13px] text-slate-500">{m.blurb}</span>
          </button>
        ))}
      </div>

      {busy === mode ? <Generating label={`Writing your ${meta.label.toLowerCase()}…`} />
      : !c ? (
        <GenerateCard icon={<meta.icon size={27} />} title={`Generate the ${meta.label.toLowerCase()}`}
          body={`${meta.blurb}. It's built only from “${doc.title}”, keeps the lecture's terminology, and lands in your library for later.`}>
          <button className="btn-primary !px-6 !py-3" disabled={Boolean(busy)} onClick={() => generate(mode)}>
            <Sparkles size={17} /> Generate from this lecture
          </button>
        </GenerateCard>
      ) : (
        <article className="pop grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="card-x paper p-7 sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <EngineBadge engine={material!.engine} />
              <div className="flex gap-2">
                <button className="btn-ghost !px-3.5 !py-2 !text-[13px]" disabled={Boolean(busy)} onClick={() => generate(mode)}><RefreshCw size={14} /> Regenerate</button>
                <button className="btn-primary !px-3.5 !py-2 !text-[13px]" onClick={() => exportSummary(doc.title, c, meta.label)}><Download size={14} /> PDF</button>
              </div>
            </div>
            <h2 className="mt-6 text-[26px] leading-tight font-bold tracking-tight text-[#14213D]">{c.headline}</h2>
            <p className="mt-4 border-l-[3px] border-[#2563EB] pl-5 text-[16.5px] leading-[1.85] text-slate-700">{c.overview}</p>
            {c.sections.map((s, i) => (
              <section key={i} className="mt-9">
                <h3 className="flex items-baseline gap-3 text-lg font-semibold text-[#14213D]">
                  <span className="display text-sm font-extrabold text-[#7C3AED]">{String(i + 1).padStart(2, "0")}</span>{s.title}
                </h3>
                <p className="mt-2.5 text-[15.5px] leading-[1.85] text-slate-700">{s.body}</p>
                {s.bullets.length > 0 && (
                  <ul className="mt-3.5 space-y-2.5">
                    {s.bullets.map((b, j) => (
                      <li key={j} className="flex gap-3 text-[15px] leading-relaxed text-slate-600">
                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C3AED]" />{b}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <div className="mt-10 flex flex-wrap gap-3 rounded-2xl bg-[#14213D] p-5">
              <p className="min-w-[200px] flex-1 text-sm leading-relaxed text-white/85"><b className="text-white">Done reading?</b> Testing yourself now is worth more than reading it twice.</p>
              <button onClick={() => go("quiz")} className="btn-primary !py-2.5"><Play size={15} /> Start a quiz</button>
              <button onClick={() => go("flashcards")} className="rounded-xl border border-white/25 px-4 py-2.5 text-sm font-bold text-white">Flashcards</button>
            </div>
          </div>

          <aside className="space-y-5">
            {c.keyPoints.length > 0 && (
              <section className="card-x p-6">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#14213D]"><Zap size={16} className="text-amber-500" /> Key points</h3>
                <ol className="mt-4 space-y-3.5">
                  {c.keyPoints.map((k, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                      <span className="display shrink-0 font-extrabold text-slate-300">{i + 1}</span>{k}
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {c.definitions.length > 0 && (
              <section className="card-x p-6">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#14213D]"><BookOpenCheck size={16} className="text-[#2563EB]" /> Definitions to know</h3>
                <dl className="mt-4 space-y-4">
                  {c.definitions.map((d) => (
                    <div key={d.term} className="border-l-2 border-violet-200 pl-3.5">
                      <dt className="text-sm font-bold text-[#14213D]">{d.term}</dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-slate-600">{d.definition}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {c.examTips.length > 0 && (
              <section className="rounded-[20px] border border-amber-200 bg-amber-50 p-6">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-amber-950"><Target size={16} /> Exam focus</h3>
                <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-amber-900">
                  {c.examTips.map((t, i) => <li key={i} className="flex gap-2.5"><Check size={15} className="mt-0.5 shrink-0" />{t}</li>)}
                </ul>
              </section>
            )}
          </aside>
        </article>
      )}
    </div>
  );
}

/* --------------------------------- notes -------------------------------- */

function Notes({ data, get, notify, go }: { data: Detail; get: (t: string) => Material | undefined; notify: (m: string) => void; go: (t: Tab) => void }) {
  const [note, setNote] = useState(data.note);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const summary = (get("summary_exam") ?? get("summary_detailed") ?? get("summary_quick"))?.content as SummaryContent | undefined;

  async function save() {
    setSaving(true);
    try { await post("/api/study", { action: "note", documentId: data.document.id, body: note }); setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })); notify("Your notes are saved to this lecture."); }
    catch (e) { notify(e instanceof Error ? e.message : "Couldn't save those notes."); }
    finally { setSaving(false); }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        <section className="card-x p-7">
          <h2 className="text-lg font-semibold text-[#14213D]">Important concepts</h2>
          <p className="mt-1 text-sm text-slate-500">Definitions the lecture gives explicitly, word for word. These are the usual source of exam questions.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {data.analysis.definitions.map((d) => (
              <div key={d.term} className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 transition hover:border-violet-300 hover:bg-violet-50/40">
                <h3 className="text-[15px] font-semibold text-[#14213D]">{d.term}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d.definition[0]?.toUpperCase()}{d.definition.slice(1)}.</p>
              </div>
            ))}
          </div>
          {data.analysis.definitions.length === 0 && <p className="mt-5 text-sm text-slate-500">This lecture doesn&apos;t define terms explicitly, so Learnify won&apos;t invent definitions for it. The key concepts opposite still show what it keeps returning to.</p>}
        </section>
        {summary?.takeaways?.length ? (
          <section className="card-x p-7">
            <h2 className="text-lg font-semibold text-[#14213D]">Key takeaways</h2>
            <ul className="mt-4 space-y-3">
              {summary.takeaways.map((t, i) => <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-slate-600"><CircleCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />{t}</li>)}
            </ul>
          </section>
        ) : (
          <section className="card-x flex flex-wrap items-center gap-4 p-6">
            <p className="min-w-[220px] flex-1 text-sm leading-relaxed text-slate-600"><b className="text-[#14213D]">No summary yet.</b> Generate one and its takeaways and exam focus will appear here alongside these concepts.</p>
            <button className="btn-primary" onClick={() => go("summary")}>Generate summary</button>
          </section>
        )}
      </div>
      <aside className="space-y-6">
        <section className="card-x p-6">
          <h2 className="text-[15px] font-semibold text-[#14213D]">Concepts, by how often they recur</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.analysis.terms.map((t, i) => (
              <span key={t} className={`rounded-full px-3 py-1.5 font-semibold ${i < 4 ? "bg-[#14213D] text-sm text-white" : i < 9 ? "bg-blue-50 text-[13px] text-[#2563EB]" : "bg-slate-100 text-xs text-slate-600"}`}>{t}</span>
            ))}
          </div>
          {summary?.examTips?.length ? (
            <div className="mt-6 rounded-2xl bg-amber-50 p-4">
              <p className="text-xs font-black tracking-widest text-amber-700 uppercase">Exam focus</p>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-amber-900">{summary.examTips.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          ) : null}
        </section>
        <section className="card-x paper p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#14213D]"><PenLine size={16} className="text-[#7C3AED]" /> Your own notes</h2>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={8}
            placeholder="The lecturer said scheduling is half the exam. Revisit aging — I keep mixing it up with priority inheritance…"
            className="mt-4 w-full resize-y rounded-xl border border-slate-200 bg-white/80 p-4 text-sm leading-[1.9] focus:border-[#2563EB]" />
          <div className="mt-3 flex items-center gap-3">
            <button className="btn-primary !py-2.5" disabled={saving} onClick={save}>{saving ? <Spinner label="Saving…" /> : <><Save size={15} /> Save notes</>}</button>
            {savedAt && <span className="text-xs font-semibold text-emerald-600">Saved at {savedAt}</span>}
          </div>
        </section>
      </aside>
    </div>
  );
}

/* --------------------------------- MCQs --------------------------------- */

function Mcqs({ doc, material, generate, busy, go }: { doc: DocItem; material?: Material; generate: Gen; busy: string; go: (t: Tab) => void }) {
  const [count, setCount] = useState(10);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const qs = (material?.content?.questions ?? []) as Mcq[];
  if (busy === "mcqs") return <Generating label={`Writing ${count} questions from this lecture…`} />;
  if (!qs.length) return (
    <GenerateCard icon={<ListChecks size={27} />} title="Generate multiple-choice questions"
      body="Each question comes from this lecture rather than a general question bank, with four options, one correct answer, and an explanation that quotes the source sentence.">
      <CountPicker value={count} set={setCount} options={[5, 10, 15, 20]} />
      <button className="btn-primary !px-6 !py-3" onClick={() => generate("mcqs", count)}><Sparkles size={17} /> Generate {count} MCQs</button>
    </GenerateCard>
  );
  const all = revealed.size === qs.length;
  return (
    <div className="pop">
      <div className="card-x mb-5 flex flex-wrap items-center gap-3 p-4">
        <EngineBadge engine={material!.engine} />
        <span className="text-sm font-semibold text-slate-500">{qs.length} questions</span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <CountPicker value={count} set={setCount} options={[5, 10, 15, 20]} />
          <button className="btn-ghost !py-2 !text-[13px]" onClick={async () => { setRevealed(new Set()); await generate("mcqs", count); }}><RefreshCw size={14} /> Regenerate</button>
          <button className="btn-ghost !py-2 !text-[13px]" onClick={() => setRevealed(all ? new Set() : new Set(qs.keys()))}>{all ? <EyeOff size={14} /> : <Eye size={14} />} {all ? "Hide" : "Show"} answers</button>
          <button className="btn-ghost !py-2 !text-[13px]" onClick={() => exportMcqs(doc.title, qs, false)}><Download size={14} /> Practice test</button>
          <button className="btn-ghost !py-2 !text-[13px]" onClick={() => exportMcqs(doc.title, qs, true)}><Download size={14} /> With answers</button>
          <button className="btn-primary !py-2 !text-[13px]" onClick={() => go("quiz")}><Play size={14} /> Sit as a quiz</button>
        </span>
      </div>
      <div className="space-y-4">
        {qs.map((q, i) => {
          const open = revealed.has(i);
          return (
            <article key={i} className="card-x p-6">
              <div className="flex items-center gap-3">
                <span className="display grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-sm font-extrabold text-[#7C3AED]">{i + 1}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{q.topic}</span>
                <button className="ml-auto flex items-center gap-1.5 text-[13px] font-bold text-[#2563EB]"
                  onClick={() => setRevealed((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })}>
                  {open ? <><EyeOff size={14} /> Hide</> : <><Eye size={14} /> Reveal answer</>}
                </button>
              </div>
              <QuestionText text={q.question} className="mt-4" />
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {q.options.map((o, j) => (
                  <div key={j} className={`flex items-start gap-2.5 rounded-xl border-[1.5px] px-3.5 py-3 text-sm leading-relaxed ${
                    open && j === q.correctIndex ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900" : "border-slate-200 text-slate-700"}`}>
                    <span className={`display grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[11px] font-bold ${open && j === q.correctIndex ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"}`}>{"ABCD"[j]}</span>
                    <span className="flex-1">{o}</span>
                    {open && j === q.correctIndex && <CircleCheck size={17} className="shrink-0 text-emerald-600" />}
                  </div>
                ))}
              </div>
              {open && <p className="pop mt-4 rounded-xl bg-blue-50/80 px-4 py-3 text-sm leading-relaxed text-slate-700"><b className="text-[#14213D]">Why: </b>{q.explanation}</p>}
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------- quiz -------------------------------- */

function Quiz({ doc, material, generate, busy, go, onSaved }: {
  doc: DocItem; material?: Material; generate: Gen; busy: string; go: (t: Tab) => void; onSaved: () => void;
}) {
  const available = (material?.content?.questions ?? []) as Mcq[];
  const [phase, setPhase] = useState<"setup" | "running" | "done">("setup");
  const [qs, setQs] = useState<Mcq[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [i, setI] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [limit, setLimit] = useState(0); // 0 = untimed
  const [timed, setTimed] = useState(true);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);

  const submit = useCallback(async (finalAnswers: (number | null)[], duration: number, questions: Mcq[]) => {
    if (submitted.current) return;
    submitted.current = true; setSubmitting(true);
    const payload = questions.map((q, k) => ({
      question: q.question, options: q.options, correctIndex: q.correctIndex,
      chosenIndex: finalAnswers[k] ?? -1, explanation: q.explanation, topic: q.topic,
    }));
    try {
      const r = await post<{ attempt: Attempt }>("/api/study", { action: "quiz", documentId: doc.id, answers: payload, durationSec: duration });
      setAttempt({ ...r.attempt, answers: payload });
    } catch {
      const correct = payload.filter((a) => a.chosenIndex === a.correctIndex).length;
      setAttempt({ id: 0, documentId: doc.id, totalQuestions: payload.length, correctAnswers: correct, incorrectAnswers: payload.length - correct, percentage: Math.round(correct / payload.length * 100), durationSec: duration, completedAt: new Date().toISOString(), answers: payload });
    }
    setPhase("done"); setSubmitting(false); onSaved();
  }, [doc.id, onSaved]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => {
    if (phase === "running" && limit > 0 && seconds >= limit) submit(answers, limit, qs);
  }, [seconds, limit, phase, answers, qs, submit]);

  function start(questions = available) {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    setQs(shuffled); setAnswers(shuffled.map(() => null)); setFlags(new Set());
    setI(0); setSeconds(0); setLimit(timed ? shuffled.length * 60 : 0);
    submitted.current = false; setAttempt(null); setPhase("running");
  }

  if (busy === "mcqs") return <Generating label="Preparing your quiz questions…" />;

  if (phase === "setup") return (
    <div className="pop grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      <div className="relative overflow-hidden rounded-[24px] bg-[#14213D] p-8 text-white sm:p-10">
        <div className="dotgrid absolute inset-0 opacity-40" />
        <div className="absolute -right-16 -bottom-16 h-56 w-56 rounded-full bg-[#7C3AED]/35 blur-3xl" />
        <div className="relative">
          <span className="flex items-center gap-2 text-xs font-black tracking-[.16em] text-violet-300 uppercase"><Play size={14} /> Interactive quiz</span>
          <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight">Ready to find out what actually stuck?</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/70">
            {available.length
              ? `${available.length} questions from “${doc.title}”, one at a time, with a navigator so you can flag the tricky ones and come back.`
              : `Learnify will write ten questions from “${doc.title}” first, then you can sit them under exam-ish conditions.`}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <label className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3.5 ring-1 transition ${timed ? "bg-white text-[#14213D] ring-white" : "bg-white/[.07] text-white ring-white/15"}`}>
              <input type="radio" name="timer" checked={timed} onChange={() => setTimed(true)} className="accent-[#7C3AED]" />
              <span className="text-sm"><b className="display flex items-center gap-1.5"><Timer size={15} /> Timed</b><span className={timed ? "text-slate-500" : "text-white/60"}>One minute per question</span></span>
            </label>
            <label className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3.5 ring-1 transition ${!timed ? "bg-white text-[#14213D] ring-white" : "bg-white/[.07] text-white ring-white/15"}`}>
              <input type="radio" name="timer" checked={!timed} onChange={() => setTimed(false)} className="accent-[#7C3AED]" />
              <span className="text-sm"><b className="display flex items-center gap-1.5"><Clock3 size={15} /> Untimed</b><span className={!timed ? "text-slate-500" : "text-white/60"}>Think as long as you like</span></span>
            </label>
          </div>
          <button className="btn-primary mt-8 !px-7 !py-3.5 !text-[15px]"
            onClick={async () => {
              if (available.length) return start();
              const m = await generate("mcqs", 10);
              if (m?.content?.questions?.length) start(m.content.questions);
            }}>
            <Play size={18} /> {available.length ? `Start ${available.length}-question quiz` : "Generate questions and start"}
          </button>
        </div>
      </div>
      <div className="card-x p-7">
        <h3 className="text-[15px] font-semibold text-[#14213D]">How the quiz works</h3>
        <ul className="mt-5 space-y-4">
          {[[ListChecks, "One question at a time", "Four options, and you can change your mind until you submit."],
            [Flag, "Flag and navigate", "The navigator shows answered, flagged and untouched questions at a glance."],
            [Trophy, "Scored on the server", "Instant results, plus a review that explains every single answer."],
            [RotateCcw, "Kept in your history", "Attempts feed your dashboard average, so you can see whether revision is working."]].map(([I, t, b]) => {
            const Icon = I as typeof Flag;
            return <li key={t as string} className="flex gap-3.5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#2563EB]"><Icon size={18} /></span>
              <p className="text-sm leading-relaxed"><b className="text-[#14213D]">{t as string}.</b> <span className="text-slate-600">{b as string}</span></p></li>;
          })}
        </ul>
        {available.length > 0 && <button onClick={() => go("mcqs")} className="mt-6 text-sm font-bold text-[#2563EB]">Want a different number of questions? Regenerate the MCQs →</button>}
      </div>
    </div>
  );

  if (phase === "done" && attempt) {
    const pct = Math.round(attempt.percentage);
    const unanswered = attempt.answers!.filter((a) => a.chosenIndex < 0).length;
    const verdict = pct >= 90 ? ["Outstanding — you could teach this one.", "Keep it warm with flashcards in a few days rather than re-reading."]
      : pct >= 75 ? ["Strong. This lecture is mostly yours.", "Read the explanations for the misses; they're usually one distinction each."]
      : pct >= 50 ? ["A real base to build on.", "Go back to the exam notes for the topics below, then retake while it's fresh."]
      : ["That's useful information, not a verdict.", "Start with the quick summary and the flashcards, then try again — the first attempt is for finding the gaps."];
    return (
      <div className="pop space-y-6">
        <div className="card-x grid items-center gap-8 p-8 sm:grid-cols-[auto_1fr_auto] sm:p-10">
          <div className="relative mx-auto grid h-40 w-40 place-items-center">
            <svg viewBox="0 0 160 160" className="absolute inset-0 -rotate-90">
              <circle cx="80" cy="80" r="68" fill="none" stroke="#EDF1F8" strokeWidth="13" />
              <circle cx="80" cy="80" r="68" fill="none" stroke={pct >= 75 ? "#059669" : pct >= 50 ? "#D97706" : "#E11D48"} strokeWidth="13" strokeLinecap="round"
                strokeDasharray="427" strokeDashoffset={427 - 427 * pct / 100} className="transition-all duration-700" />
            </svg>
            <span className="text-center"><b className="display block text-[38px] leading-none font-extrabold text-[#14213D]">{pct}%</b>
              <span className="mt-1 block text-[11px] font-black tracking-widest text-slate-400 uppercase">final score</span></span>
          </div>
          <div>
            <span className="flex items-center gap-2 text-xs font-black tracking-[.16em] text-[#7C3AED] uppercase"><Trophy size={14} /> Quiz results</span>
            <h2 className="mt-3 text-2xl leading-tight font-bold tracking-tight text-[#14213D]">{verdict[0]}</h2>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-slate-600">{verdict[1]}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {[[`${attempt.totalQuestions}`, "questions", "bg-slate-100 text-slate-700"],
                [`${attempt.correctAnswers}`, "correct", "bg-emerald-50 text-emerald-800"],
                [`${attempt.incorrectAnswers - unanswered}`, "incorrect", "bg-rose-50 text-rose-800"],
                ...(unanswered ? [[`${unanswered}`, "left blank", "bg-amber-50 text-amber-800"]] : []),
                [clock(attempt.durationSec), "time taken", "bg-blue-50 text-[#2563EB]"]].map(([n, l, c]) => (
                <span key={l} className={`rounded-2xl px-4 py-2.5 ${c}`}><b className="display text-lg">{n}</b> <span className="text-xs font-bold">{l}</span></span>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <button className="btn-primary" onClick={() => start(qs)}><RotateCcw size={16} /> Retake quiz</button>
            <button className="btn-ghost" onClick={() => go("flashcards")}><Layers size={16} /> Revise with flashcards</button>
            <button className="btn-ghost" onClick={() => go("summary")}><NotebookPen size={16} /> Back to summary</button>
          </div>
        </div>

        <section>
          <h3 className="mb-4 text-lg font-semibold text-[#14213D]">Question-by-question review</h3>
          <div className="space-y-4">
            {attempt.answers!.map((a, k) => {
              const right = a.chosenIndex === a.correctIndex;
              return (
                <article key={k} className={`card-x border-l-4 p-6 ${right ? "!border-l-emerald-500" : "!border-l-rose-500"}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`display grid h-8 w-8 place-items-center rounded-xl text-sm font-extrabold ${right ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{k + 1}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{a.topic}</span>
                    <span className={`ml-auto flex items-center gap-1.5 text-[13px] font-bold ${right ? "text-emerald-700" : "text-rose-600"}`}>
                      {right ? <><CircleCheck size={16} /> Correct</> : a.chosenIndex < 0 ? <><Clock3 size={16} /> Left blank</> : <><X size={16} /> Not this time</>}
                    </span>
                  </div>
                  <QuestionText text={a.question} className="mt-4" />
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {a.options.map((o, j) => (
                      <div key={j} className={`flex items-start gap-2.5 rounded-xl border-[1.5px] px-3.5 py-3 text-sm leading-relaxed ${
                        j === a.correctIndex ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900"
                        : j === a.chosenIndex ? "border-rose-400 bg-rose-50 text-rose-900" : "border-slate-200 text-slate-500"}`}>
                        <span className="display grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-slate-100 text-[11px] font-bold">{"ABCD"[j]}</span>
                        <span className="flex-1">{o}{j === a.chosenIndex && j !== a.correctIndex && <b className="ml-2 text-xs">← your answer</b>}</span>
                        {j === a.correctIndex && <CircleCheck size={17} className="shrink-0 text-emerald-600" />}
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 rounded-xl bg-blue-50/80 px-4 py-3 text-sm leading-relaxed text-slate-700"><b className="text-[#14213D]">Why: </b>{a.explanation}</p>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  const q = qs[i];
  if (!q) return null;
  const answered = answers.filter((a) => a !== null).length;
  const remaining = limit ? Math.max(0, limit - seconds) : seconds;
  const urgent = limit > 0 && remaining <= 60;
  return (
    <div className="pop grid gap-6 lg:grid-cols-[1.7fr_.85fr]">
      <div className="card-x overflow-hidden">
        <div className="h-2 bg-slate-100"><div className="h-full rounded-r-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] transition-all duration-500" style={{ width: `${((i + 1) / qs.length) * 100}%` }} /></div>
        <div className="p-7 sm:p-9">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold text-slate-500">Question <b className="display text-lg text-[#14213D]">{i + 1}</b> of {qs.length}</span>
            <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-[#7C3AED]">{q.topic}</span>
            <span className={`ml-auto flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-extrabold tabular-nums ${urgent ? "animate-pulse bg-rose-100 text-rose-700" : "bg-slate-100 text-[#14213D]"}`}>
              <Timer size={16} /> {clock(remaining)}{limit ? "" : " elapsed"}
            </span>
          </div>
          <QuestionText text={q.question} className="mt-7 [&>p:first-child]:text-xl [&>p:first-child]:leading-snug" />
          <div className="mt-7 space-y-3">
            {q.options.map((o, j) => (
              <button key={j} onClick={() => setAnswers((a) => a.map((v, k) => (k === i ? j : v)))}
                className={`flex w-full items-start gap-3.5 rounded-2xl border-[1.5px] px-5 py-4 text-left text-[15px] leading-relaxed transition ${
                  answers[i] === j ? "border-[#2563EB] bg-blue-50 font-semibold text-[#14213D] shadow-[0_0_0_3px_rgba(37,99,235,.14)]"
                  : "border-slate-200 text-slate-700 hover:border-[#2563EB]/60 hover:bg-blue-50/40"}`}>
                <span className={`display grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[13px] font-extrabold ${answers[i] === j ? "bg-[#2563EB] text-white" : "bg-slate-100 text-slate-500"}`}>{"ABCD"[j]}</span>
                <span className="flex-1 pt-1">{o}</span>
                {answers[i] === j && <CircleCheck size={20} className="mt-1 shrink-0 text-[#2563EB]" />}
              </button>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft size={16} /> Previous</button>
            <button onClick={() => setFlags((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })}
              className={`btn-ghost ${flags.has(i) ? "!border-amber-400 !bg-amber-50 !text-amber-800" : ""}`}>
              <Flag size={15} /> {flags.has(i) ? "Flagged" : "Flag for later"}
            </button>
            {i < qs.length - 1 ? (
              <button className="btn-primary ml-auto" onClick={() => setI(i + 1)}>Next question <ArrowRight size={16} /></button>
            ) : (
              <button className="btn-primary ml-auto !bg-emerald-600" disabled={submitting} onClick={() => submit(answers, seconds, qs)}>
                {submitting ? <Spinner label="Scoring…" /> : <><Trophy size={16} /> Submit quiz</>}
              </button>
            )}
          </div>
        </div>
      </div>

      <aside className="card-x h-fit p-6">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[15px] font-semibold text-[#14213D]">Navigator</h3>
          <span className="text-xs font-bold text-slate-400">{answered}/{qs.length} answered</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(answered / qs.length) * 100}%` }} />
        </div>
        <div className="mt-5 grid grid-cols-5 gap-2">
          {qs.map((_, k) => (
            <button key={k} onClick={() => setI(k)}
              className={`display relative aspect-square rounded-xl text-sm font-extrabold transition ${
                k === i ? "bg-[#14213D] text-white ring-4 ring-blue-100"
                : answers[k] !== null ? "bg-blue-100 text-[#2563EB] hover:bg-blue-200"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>
              {k + 1}
              {flags.has(k) && <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-amber-400" />}
            </button>
          ))}
        </div>
        <ul className="mt-5 space-y-2 text-xs font-semibold text-slate-500">
          <li className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-blue-100" /> Answered</li>
          <li className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-amber-400" /> Flagged to revisit</li>
          <li className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-slate-100" /> Still to do</li>
        </ul>
        <button className="btn-primary mt-6 w-full !bg-emerald-600" disabled={submitting}
          onClick={() => { if (answered < qs.length && !window.confirm(`${qs.length - answered} question(s) are still blank. Submit anyway?`)) return; submit(answers, seconds, qs); }}>
          {submitting ? <Spinner label="Scoring…" /> : "Submit and see results"}
        </button>
        <button className="mt-3 w-full text-center text-[13px] font-semibold text-slate-400 hover:text-rose-600"
          onClick={() => { if (window.confirm("Leave this quiz? Your answers won't be saved.")) setPhase("setup"); }}>
          Abandon quiz
        </button>
      </aside>
    </div>
  );
}

/* ------------------------------ flashcards ------------------------------ */

function Cards({ doc, material, progress, generate, busy }: {
  doc: DocItem; material?: Material; progress: Detail["progress"]; generate: Gen; busy: string;
}) {
  const cards = useMemo(() => (material?.content?.cards ?? []) as Flashcard[], [material]);
  const [order, setOrder] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [onlyRevision, setOnlyRevision] = useState(false);
  const [marks, setMarks] = useState<Map<string, string>>(new Map());
  const [count, setCount] = useState(12);

  useEffect(() => { setOrder(cards.map((_, i) => i)); setPos(0); setFlipped(false); }, [cards.length, material?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (material) setMarks(new Map(progress.filter((p) => p.materialId === material.id).map((p) => [p.cardKey, p.status])));
  }, [material?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const key = (c: Flashcard) => c.front.slice(0, 180);
  const deck = order.map((i) => cards[i]).filter(Boolean).filter((c) => !onlyRevision || marks.get(key(c)) === "revision");
  const card = deck[Math.min(pos, Math.max(0, deck.length - 1))];
  const move = (d: number) => { setFlipped(false); setTimeout(() => setPos((p) => Math.max(0, Math.min(deck.length - 1, p + d))), flipped ? 160 : 0); };

  async function mark(status: string) {
    if (!card || !material) return;
    const next = marks.get(key(card)) === status ? "" : status;
    setMarks((m) => { const n = new Map(m); next ? n.set(key(card), next) : n.delete(key(card)); return n; });
    post("/api/study", { action: "card", materialId: material.id, cardKey: key(card), status: next }).catch(() => {});
    if (next === "understood" && !onlyRevision && pos < deck.length - 1) move(1);
  }

  if (busy === "flashcards") return <Generating label={`Building a deck of ${count} cards…`} />;
  if (!cards.length) return (
    <GenerateCard icon={<Layers size={27} />} title="Generate flashcards from this lecture"
      body="Concepts on the front, the lecture's own explanation on the back. Shuffle them, mark what you know, and keep a revision pile for the stubborn ones.">
      <CountPicker value={count} set={setCount} options={[8, 12, 16, 20]} />
      <button className="btn-primary !px-6 !py-3" onClick={() => generate("flashcards", count)}><Sparkles size={17} /> Build {count}-card deck</button>
    </GenerateCard>
  );

  const known = cards.filter((c) => marks.get(key(c)) === "understood").length;
  const revision = cards.filter((c) => marks.get(key(c)) === "revision").length;

  return (
    <div className="pop grid gap-6 lg:grid-cols-[1.65fr_.8fr]">
      <div>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <EngineBadge engine={material!.engine} />
          <span className="text-sm font-semibold text-slate-500">Card {deck.length ? Math.min(pos, deck.length - 1) + 1 : 0} of {deck.length}</span>
          <span className="ml-auto flex gap-2">
            <button className="btn-ghost !py-2 !text-[13px]" onClick={() => { setOrder([...order].sort(() => Math.random() - 0.5)); setPos(0); setFlipped(false); }}><Shuffle size={14} /> Shuffle</button>
            <button className="btn-ghost !py-2 !text-[13px]" onClick={() => exportCards(doc.title, cards)}><Download size={14} /> PDF</button>
            <button className="btn-ghost !py-2 !text-[13px]" onClick={() => generate("flashcards", count)}><RefreshCw size={14} /> Regenerate</button>
          </span>
        </div>
        <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-200/70">
          <div className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] transition-all duration-500" style={{ width: `${deck.length ? ((Math.min(pos, deck.length - 1) + 1) / deck.length) * 100 : 0}%` }} />
        </div>

        {card ? (
          <>
            <div className={`flip h-[360px] cursor-pointer sm:h-[400px] ${flipped ? "flipped" : ""}`} onClick={() => setFlipped(!flipped)} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); setFlipped(!flipped); } if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}>
              <div className="flip-inner">
                <div className="flip-face rounded-[26px] bg-[#14213D] p-8 text-white shadow-[0_35px_65px_-35px_rgba(20,33,61,.75)] sm:p-10">
                  <div className="dotgrid absolute inset-0 opacity-40" />
                  <div className="absolute -right-14 -bottom-14 h-52 w-52 rounded-full border-[20px] border-white/[.07]" />
                  <div className="relative flex h-full flex-col">
                    <span className="flex items-center gap-2.5">
                      <span className="rounded-full bg-[#7C3AED] px-3 py-1 text-[11px] font-black tracking-widest uppercase">{card.topic}</span>
                      {marks.get(key(card)) && <span className={`rounded-full px-3 py-1 text-[11px] font-black tracking-widest uppercase ${marks.get(key(card)) === "understood" ? "bg-emerald-500/25 text-emerald-200" : "bg-amber-400/25 text-amber-200"}`}>{marks.get(key(card)) === "understood" ? "Understood" : "For revision"}</span>}
                    </span>
                    <p className="display my-auto text-center text-[26px] leading-snug font-semibold tracking-tight sm:text-[32px]">{card.front}</p>
                    <p className="flex items-center justify-center gap-2 text-sm font-semibold text-white/55"><RotateCcw size={15} /> Say your answer out loud, then tap to flip</p>
                  </div>
                </div>
                <div className="flip-face flip-back paper rounded-[26px] border border-slate-200 p-8 shadow-[0_35px_65px_-35px_rgba(20,33,61,.5)] sm:p-10">
                  <div className="flex h-full flex-col">
                    <span className="text-[11px] font-black tracking-[.16em] text-[#2563EB] uppercase">From the lecture</span>
                    <p className="nice-scroll my-auto max-h-full overflow-y-auto text-center text-[18px] leading-[1.85] text-slate-800 sm:text-[19px]">{card.back}</p>
                    <p className="text-center text-sm font-semibold text-slate-400">Tap to flip back</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button className="btn-ghost" disabled={pos === 0} onClick={() => move(-1)}><ArrowLeft size={16} /> Previous</button>
              <button onClick={() => mark("revision")}
                className={`rounded-xl border-[1.5px] px-5 py-3 text-sm font-bold transition ${marks.get(key(card)) === "revision" ? "border-amber-500 bg-amber-100 text-amber-900" : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"}`}>
                Revise again
              </button>
              <button onClick={() => mark("understood")}
                className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition ${marks.get(key(card)) === "understood" ? "bg-emerald-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
                <Check size={16} /> I know this
              </button>
              <button className="btn-ghost" disabled={pos >= deck.length - 1} onClick={() => move(1)}>Next <ArrowRight size={16} /></button>
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">Keyboard: space flips the card, arrows move through the deck.</p>
          </>
        ) : (
          <Empty icon={<CircleCheck size={24} />} title="Nothing in the revision pile"
            body="Cards you mark “Revise again” collect here, so a later session can go straight to the ones that didn't stick."
            action={<button className="btn-primary" onClick={() => { setOnlyRevision(false); setPos(0); }}>Show the whole deck</button>} />
        )}
      </div>

      <aside className="card-x h-fit p-6">
        <h3 className="text-[15px] font-semibold text-[#14213D]">Deck progress</h3>
        <div className="mt-5 flex items-center gap-5">
          <div className="relative grid h-24 w-24 shrink-0 place-items-center">
            <svg viewBox="0 0 96 96" className="absolute inset-0 -rotate-90">
              <circle cx="48" cy="48" r="40" fill="none" stroke="#EDF1F8" strokeWidth="10" />
              <circle cx="48" cy="48" r="40" fill="none" stroke="#059669" strokeWidth="10" strokeLinecap="round" strokeDasharray="251" strokeDashoffset={251 - 251 * (cards.length ? known / cards.length : 0)} className="transition-all duration-500" />
            </svg>
            <b className="display text-lg text-[#14213D]">{known}/{cards.length}</b>
          </div>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5"><i className="h-3 w-3 rounded bg-emerald-600" /><b className="text-[#14213D]">{known}</b> understood</li>
            <li className="flex items-center gap-2.5"><i className="h-3 w-3 rounded bg-amber-400" /><b className="text-[#14213D]">{revision}</b> for revision</li>
            <li className="flex items-center gap-2.5"><i className="h-3 w-3 rounded bg-slate-200" /><b className="text-[#14213D]">{cards.length - known - revision}</b> not judged</li>
          </ul>
        </div>
        <button disabled={!revision && !onlyRevision} onClick={() => { setOnlyRevision(!onlyRevision); setPos(0); setFlipped(false); }}
          className={`mt-6 w-full rounded-xl px-4 py-3 text-sm font-bold transition ${onlyRevision ? "bg-[#14213D] text-white" : "bg-amber-50 text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"}`}>
          {onlyRevision ? "Back to the full deck" : revision ? `Study the ${revision}-card revision pile` : "Revision pile is empty"}
        </button>
        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-3 text-xs font-black tracking-widest text-slate-400 uppercase">All cards</p>
          <div className="nice-scroll max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {cards.map((c, i) => (
              <button key={i} onClick={() => { setOnlyRevision(false); setOrder(cards.map((_, k) => k)); setPos(i); setFlipped(false); }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-slate-600 transition hover:bg-slate-50">
                <i className={`h-2.5 w-2.5 shrink-0 rounded-full ${marks.get(key(c)) === "understood" ? "bg-emerald-500" : marks.get(key(c)) === "revision" ? "bg-amber-400" : "bg-slate-200"}`} />
                <span className="truncate">{c.topic}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}

/* ---------------------------- short questions --------------------------- */

function Short({ doc, material, generate, busy }: { doc: DocItem; material?: Material; generate: Gen; busy: string }) {
  const [count, setCount] = useState(8);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const qs = (material?.content?.questions ?? []) as ShortQuestion[];
  if (busy === "short_questions") return <Generating label={`Writing ${count} short-answer questions…`} />;
  if (!qs.length) return (
    <GenerateCard icon={<PenLine size={27} />} title="Generate short-answer questions"
      body="The kind of prompts that appear in written papers, each with a suggested answer drawn from the lecture and a note on what earns the marks.">
      <CountPicker value={count} set={setCount} options={[5, 8, 10, 15]} />
      <button className="btn-primary !px-6 !py-3" onClick={() => generate("short_questions", count)}><Sparkles size={17} /> Generate {count} questions</button>
    </GenerateCard>
  );
  return (
    <div className="pop">
      <div className="card-x mb-5 flex flex-wrap items-center gap-3 p-4">
        <EngineBadge engine={material!.engine} />
        <span className="text-sm font-semibold text-slate-500">{qs.length} questions · {qs.reduce((a, q) => a + q.marks, 0)} marks in total</span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <CountPicker value={count} set={setCount} options={[5, 8, 10, 15]} />
          <button className="btn-ghost !py-2 !text-[13px]" onClick={async () => { setOpen(new Set()); await generate("short_questions", count); }}><RefreshCw size={14} /> Regenerate</button>
          <button className="btn-ghost !py-2 !text-[13px]" onClick={() => setOpen(open.size === qs.length ? new Set() : new Set(qs.keys()))}><Eye size={14} /> {open.size === qs.length ? "Hide all" : "Reveal all"}</button>
          <button className="btn-primary !py-2 !text-[13px]" onClick={() => exportShort(doc.title, qs)}><Download size={14} /> PDF</button>
        </span>
      </div>
      <div className="space-y-4">
        {qs.map((q, i) => (
          <article key={i} className="card-x overflow-hidden">
            <div className="flex flex-wrap items-start gap-4 p-6">
              <span className="display grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-sm font-extrabold text-emerald-700">Q{i + 1}</span>
              <div className="min-w-[220px] flex-1">
                <h3 className="text-[17px] leading-snug font-semibold text-[#14213D]">{q.question}</h3>
                <p className="mt-2 flex gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{q.topic}</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{q.marks} marks</span>
                </p>
              </div>
              <button className={open.has(i) ? "btn-ghost !py-2 !text-[13px]" : "btn-primary !py-2 !text-[13px]"}
                onClick={() => setOpen((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })}>
                {open.has(i) ? <><EyeOff size={14} /> Hide answer</> : <><Eye size={14} /> Reveal answer</>}
              </button>
            </div>
            {open.has(i) && (
              <div className="pop border-t border-slate-100 bg-[#F8FAFC] px-6 py-6 sm:pl-20">
                <p className="text-[11px] font-black tracking-[.16em] text-[#2563EB] uppercase">Suggested answer</p>
                <p className="mt-2.5 max-w-3xl text-[15.5px] leading-[1.9] text-slate-800">{q.answer}</p>
                {q.explanation && <p className="mt-4 max-w-3xl rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"><b>What earns marks: </b>{q.explanation}</p>}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
