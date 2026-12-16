"use client";
import { GraduationCap, Loader2, Sparkles, Cpu } from "lucide-react";
import type { ReactNode } from "react";

export type User = { id: number; fullName: string; email: string; university: string; fieldOfStudy: string; createdAt: string };
export type DocItem = {
  id: number; title: string; fileName: string; fileSize: number; pageCount: number; wordCount: number;
  subject: string; sourceKind: string; processingStatus: string; createdAt: string;
  excerpt?: string; materials?: string[]; bestScore?: number | null; attempts?: number; extractedText?: string;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Material = { id: number; documentId: number; type: string; title: string; content: any; engine: string; createdAt: string; updatedAt: string };
export type Attempt = {
  id: number; documentId: number; totalQuestions: number; correctAnswers: number; incorrectAnswers: number;
  percentage: number; durationSec: number; completedAt: string;
  answers?: { question: string; options: string[]; correctIndex: number; chosenIndex: number; explanation: string; topic: string }[];
};
export type Activity = { id: number; kind: string; label: string; documentId: number | null; createdAt: string };
export type SampleMeta = { id: string; title: string; subject: string; pages: number; blurb: string };
export type LibraryData = {
  documents: DocItem[]; attempts: Attempt[]; activities: Activity[];
  summaryCount: number; materialCount: number; samples: SampleMeta[];
};

export async function api<T = Record<string, unknown>>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}
export const post = <T,>(url: string, body: unknown) => api<T>(url, { method: "POST", body: JSON.stringify(body) });

export const fmtDate = (s: string) => new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
export const ago = (s: string) => {
  const mins = Math.floor((Date.now() - new Date(s).getTime()) / 60000);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  const d = Math.floor(mins / 1440);
  return d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : fmtDate(s);
};
export const fmtSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.max(0, sec % 60)).padStart(2, "0")}`;

/* document covers get a stable colour from their subject, so a library stays scannable */
const COVERS = [
  ["#14213D", "#2563EB"], ["#3B1470", "#7C3AED"], ["#064E3B", "#059669"],
  ["#7C2D12", "#EA580C"], ["#831843", "#DB2777"], ["#0C4A6E", "#0284C7"],
];
export function cover(subject: string) {
  let h = 0; for (const c of subject) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COVERS[h % COVERS.length];
}

export function Logo({ dark = false, small = false }: { dark?: boolean; small?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-[#2563EB] text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,.9)]">
        <GraduationCap size={22} strokeWidth={2.2} />
      </span>
      {!small && (
        <span className="leading-none">
          <span className={`display block text-[17px] font-bold tracking-tight ${dark ? "text-white" : "text-[#14213D]"}`}>
            Learnify <span className="text-[#7C3AED]">AI</span>
          </span>
          <span className={`mt-0.5 block text-[10px] font-medium tracking-[.14em] uppercase ${dark ? "text-white/50" : "text-slate-400"}`}>
            Learn smarter
          </span>
        </span>
      )}
    </span>
  );
}

export function Avatar({ name, size = 38 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "L";
  return (
    <span style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="display grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#7C3AED] font-bold text-white">
      {initials}
    </span>
  );
}

/** Honest labelling: students always know which engine produced a material. */
export function EngineBadge({ engine }: { engine: string }) {
  return engine === "gemini" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-violet-700">
      <Sparkles size={12} /> Google Gemini
    </span>
  ) : (
    <span title="Generated on the server from the sentences of your lecture. Add a GEMINI_API_KEY and Learnify switches to Gemini automatically."
      className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563EB]">
      <Cpu size={12} /> Built-in study engine
    </span>
  );
}

export function Spinner({ label }: { label: string }) {
  return <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" />{label}</span>;
}

export function Generating({ label }: { label: string }) {
  return (
    <div className="card-x pop p-7">
      <div className="mb-6 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-100 text-[#7C3AED]">
          <Loader2 size={20} className="animate-spin" />
        </span>
        <div>
          <p className="display font-semibold text-[#14213D]">{label}</p>
          <p className="text-sm text-slate-500">Reading your lecture and grounding every line in it…</p>
        </div>
      </div>
      <div className="space-y-3">
        {[92, 78, 86, 64, 82, 52].map((w, i) => <div key={i} className="skeleton h-4" style={{ width: `${w}%` }} />)}
      </div>
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card-x grid place-items-center px-6 py-14 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-[#2563EB]">{icon}</span>
      <h3 className="text-lg font-semibold text-[#14213D]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function DocCover({ doc, className = "h-28" }: { doc: DocItem; className?: string }) {
  const [a, b] = cover(doc.subject + doc.title);
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      <div className="dotgrid absolute inset-0 opacity-60" />
      <div className="absolute -right-5 -bottom-8 h-28 w-28 rounded-full border-[14px] border-white/10" />
      <span className="absolute top-3.5 left-4 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-black tracking-wider text-[#14213D]">
        {doc.sourceKind === "paste" ? "NOTES" : "PDF"}
      </span>
      {doc.sourceKind === "sample" && (
        <span className="absolute top-3.5 right-4 rounded-md bg-amber-300 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-950">SAMPLE</span>
      )}
      <div className="absolute right-4 bottom-3.5 left-4">
        <p className="truncate text-[11px] font-bold tracking-[.12em] text-white/70 uppercase">{doc.subject}</p>
        <p className="display line-clamp-2 text-[15px] leading-snug font-semibold text-white">{doc.title}</p>
      </div>
    </div>
  );
}

export const MATERIAL_LABELS: Record<string, string> = {
  summary_quick: "Quick summary", summary_detailed: "Detailed summary", summary_exam: "Exam notes",
  mcqs: "MCQs", flashcards: "Flashcards", short_questions: "Short questions",
};
