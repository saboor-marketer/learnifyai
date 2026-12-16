"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, Award, BookOpenCheck, CalendarDays, Check, CircleCheck, Cpu, FileText,
  Files, Flame, Layers, LayoutDashboard, Library as LibraryIcon, ListChecks, LogOut,
  NotebookPen, PenLine, Play, Plus, Search, Settings2, Sparkles, Trash2, TrendingUp,
  Target as Target2, Trophy as TrophyIcon, UploadCloud, UserRound, X,
} from "lucide-react";
import { Auth, Landing } from "@/components/landing";
import { Workspace, type Tab } from "@/components/workspace";
import {
  ago, api, Avatar, DocCover, Empty, fmtDate, fmtSize, Logo, MATERIAL_LABELS, post, Spinner,
  type DocItem, type LibraryData, type User,
} from "@/components/shared";

type Section = "dashboard" | "upload" | "library" | "profile" | "workspace";

export default function Home() {
  const [view, setView] = useState<"loading" | "landing" | "auth" | "app">("loading");
  const [authMode, setAuthMode] = useState<"login" | "register" | "forgot">("register");
  const [user, setUser] = useState<User | null>(null);
  const [gemini, setGemini] = useState(false);
  const [data, setData] = useState<LibraryData | null>(null);
  const [section, setSection] = useState<Section>("dashboard");
  const [openId, setOpenId] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState("");
  const [demoBusy, setDemoBusy] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(null);

  const notify = useCallback((m: string) => {
    setToast(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4600);
  }, []);
  const refresh = useCallback(async () => {
    try { setData(await api<LibraryData>("/api/documents")); } catch { /* keep what we have */ }
  }, []);

  useEffect(() => {
    api<{ user: User | null; gemini: boolean }>("/api/auth").then(async (r) => {
      setGemini(r.gemini);
      if (r.user) { setUser(r.user); await refresh(); setView("app"); }
      else setView("landing");
    }).catch(() => setView("landing"));
  }, [refresh]);

  const enter = async (u: User, to: Section = "dashboard") => {
    setUser(u); setSection(to); setView("app"); await refresh();
  };
  async function demo() {
    setDemoBusy(true);
    try {
      const r = await post<{ user: User }>("/api/auth", { action: "demo" });
      await enter(r.user);
      notify("Welcome to the demo. The three lectures are labelled samples — upload your own PDF whenever you're ready.");
    } catch (e) { notify(e instanceof Error ? e.message : "The demo didn't open."); }
    finally { setDemoBusy(false); }
  }
  async function logout() {
    await post("/api/auth", { action: "logout" }).catch(() => {});
    setUser(null); setData(null); setView("landing");
  }
  const open = (id: number, t: Tab = "overview") => { setOpenId(id); setTab(t); setSection("workspace"); window.scrollTo({ top: 0 }); };
  const go = (s: Section) => { setSection(s); window.scrollTo({ top: 0 }); };

  if (view === "loading") return (
    <div className="grid min-h-screen place-items-center bg-[#F8FAFC]">
      <div className="text-center"><Logo /><p className="mt-5 text-sm font-semibold text-slate-400">Opening your library…</p></div>
    </div>
  );
  if (view === "landing") return (
    <>
      <Landing user={user} demoBusy={demoBusy} onDemo={demo} onDashboard={() => setView("app")}
        onAuth={(m) => { setAuthMode(m); setView("auth"); }} />
      {toast && <Toast message={toast} />}
    </>
  );
  if (view === "auth") return (
    <>
      <Auth initial={authMode} demoBusy={demoBusy} onDemo={demo} onBack={() => setView("landing")}
        onAuthed={(u) => enter(u)} />
      {toast && <Toast message={toast} />}
    </>
  );
  if (!user) return null;

  const NAV: { id: Section; label: string; icon: typeof Play; badge?: number }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "upload", label: "Upload lecture", icon: UploadCloud },
    { id: "library", label: "My library", icon: LibraryIcon, badge: data?.documents.length },
    { id: "profile", label: "Profile & settings", icon: Settings2 },
  ];
  const titles: Record<Section, string> = {
    dashboard: "Dashboard", upload: "Upload a lecture", library: "My library",
    profile: "Profile & settings", workspace: "Study workspace",
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:flex">
      {/* sidebar */}
      <aside className="sticky top-0 z-30 hidden h-screen w-[272px] shrink-0 flex-col bg-[#14213D] p-6 lg:flex">
        <div className="dotgrid pointer-events-none absolute inset-0 opacity-30" />
        <button onClick={() => setView("landing")} className="relative w-fit text-left"><Logo dark /></button>
        <nav className="relative mt-10 space-y-1.5">
          <p className="px-3 pb-2 text-[10px] font-black tracking-[.18em] text-white/35 uppercase">Study</p>
          {NAV.map((n) => {
            const active = section === n.id || (section === "workspace" && n.id === "library");
            return (
              <button key={n.id} onClick={() => go(n.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                  active ? "bg-white text-[#14213D] shadow-lg" : "text-white/70 hover:bg-white/[.08] hover:text-white"}`}>
                <n.icon size={18} className={active ? "text-[#2563EB]" : ""} />
                <span className="flex-1 text-left">{n.label}</span>
                {n.badge !== undefined && n.badge > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${active ? "bg-blue-100 text-[#2563EB]" : "bg-white/12 text-white/70"}`}>{n.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="relative mt-8 overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] p-5 text-white">
          <Sparkles size={22} className="text-white/80" />
          <p className="display mt-3 leading-snug font-semibold">New slides from today&apos;s lecture?</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">Turn them into a quiz before the details fade.</p>
          <button onClick={() => go("upload")} className="mt-4 w-full rounded-xl bg-white py-2.5 text-sm font-bold text-[#14213D] transition hover:-translate-y-0.5">
            Upload PDF
          </button>
        </div>

        <div className="relative mt-auto">
          <div className="flex items-center gap-3 rounded-2xl bg-white/[.07] p-3.5">
            <Avatar name={user.fullName} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
              <p className="truncate text-xs text-white/50">{user.fieldOfStudy || user.email}</p>
            </div>
            <button onClick={logout} title="Log out" className="rounded-lg p-2 text-white/55 transition hover:bg-white/10 hover:text-white"><LogOut size={17} /></button>
          </div>
          <p className="mt-3.5 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-white/40">
            {gemini ? <><Sparkles size={12} className="text-violet-300" /> Google Gemini connected</> : <><Cpu size={12} /> Built-in study engine active</>}
          </p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-4 px-5 lg:px-8">
            <span className="lg:hidden"><Logo small /></span>
            <h2 className="display text-[17px] font-semibold text-[#14213D]">{titles[section]}</h2>
            <div className="ml-auto flex items-center gap-3">
              <button onClick={() => go("upload")} className="btn-primary !py-2.5"><Plus size={16} /> <span className="hidden sm:inline">New lecture</span></button>
              <button onClick={() => go("profile")}><Avatar name={user.fullName} size={38} /></button>
            </div>
          </div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-2.5 lg:hidden">
            {NAV.map((n) => (
              <button key={n.id} onClick={() => go(n.id)}
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-bold whitespace-nowrap ${section === n.id ? "bg-[#14213D] text-white" : "bg-slate-100 text-slate-600"}`}>
                <n.icon size={15} /> {n.label}
              </button>
            ))}
            <button onClick={logout} className="flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-2 text-[13px] font-bold text-slate-600"><LogOut size={15} /> Log out</button>
          </nav>
        </header>

        <main className="mx-auto max-w-[1180px] px-5 py-7 pb-20 lg:px-8">
          {!data ? (
            <div className="space-y-5"><div className="skeleton h-36 !rounded-3xl" /><div className="grid gap-5 sm:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-32 !rounded-3xl" />)}</div></div>
          ) : section === "workspace" && openId ? (
            <Workspace key={openId} docId={openId} initialTab={tab} onBack={() => go("library")} notify={notify} refresh={refresh} />
          ) : section === "upload" ? (
            <Upload data={data} notify={notify} refresh={refresh} open={open} gemini={gemini} />
          ) : section === "library" ? (
            <Library data={data} open={open} go={go} notify={notify} refresh={refresh} />
          ) : section === "profile" ? (
            <Profile user={user} setUser={setUser} data={data} notify={notify} logout={logout} gemini={gemini} />
          ) : (
            <Dashboard user={user} data={data} open={open} go={go} />
          )}
        </main>
      </div>
      {toast && <Toast message={toast} />}
    </div>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div className="pop fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl bg-[#14213D] px-5 py-4 text-sm leading-relaxed font-medium text-white shadow-2xl">
      <CircleCheck size={19} className="mt-0.5 shrink-0 text-emerald-400" />{message}
    </div>
  );
}

function DocCard({ doc, open, onDelete }: { doc: DocItem; open: (id: number, t?: Tab) => void; onDelete?: (d: DocItem) => void }) {
  return (
    <article className="card-x group overflow-hidden transition hover:-translate-y-1 hover:shadow-[0_26px_45px_-28px_rgba(20,33,61,.45)]">
      <button onClick={() => open(doc.id)} className="block w-full text-left">
        <DocCover doc={doc} />
      </button>
      <div className="p-5">
        <p className="flex items-center gap-3 text-xs font-semibold text-slate-400">
          <span>{doc.pageCount} pages</span><span>{doc.wordCount.toLocaleString()} words</span><span className="ml-auto">{ago(doc.createdAt)}</span>
        </p>
        <div className="mt-3.5 flex min-h-[26px] flex-wrap gap-1.5">
          {doc.materials?.length ? [...new Set(doc.materials.map((m) => m.startsWith("summary") ? "Summary" : MATERIAL_LABELS[m]))].map((m) => (
            <span key={m} className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563EB]">{m}</span>
          )) : <span className="text-xs font-semibold text-slate-400">No materials generated yet</span>}
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
          {doc.bestScore !== null && doc.bestScore !== undefined ? (
            <span className={`flex items-center gap-1.5 text-[13px] font-extrabold ${doc.bestScore >= 75 ? "text-emerald-600" : doc.bestScore >= 50 ? "text-amber-600" : "text-rose-600"}`}>
              <Award size={15} /> Best {Math.round(doc.bestScore)}%
            </span>
          ) : <span className="text-[13px] font-semibold text-slate-400">Quiz not attempted</span>}
          <span className="ml-auto flex items-center gap-1">
            <button onClick={() => open(doc.id, "quiz")} title="Sit a quiz" className="rounded-lg p-2 text-slate-400 transition hover:bg-violet-50 hover:text-[#7C3AED]"><Play size={16} /></button>
            <button onClick={() => open(doc.id, "flashcards")} title="Flashcards" className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600"><Layers size={16} /></button>
            {onDelete && <button onClick={() => onDelete(doc)} title="Delete document" className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>}
            <button onClick={() => open(doc.id)} className="ml-1 flex items-center gap-1 text-[13px] font-bold text-[#2563EB]">Open <ArrowRight size={14} /></button>
          </span>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------- dashboard ------------------------------ */

function Dashboard({ user, data, open, go }: { user: User; data: LibraryData; open: (id: number, t?: Tab) => void; go: (s: Section) => void }) {
  const first = user.fullName.split(" ")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const avg = data.attempts.length ? Math.round(data.attempts.reduce((a, b) => a + b.percentage, 0) / data.attempts.length) : null;
  const latest = data.documents[0];
  const trend = [...data.attempts].slice(0, 8).reverse();
  const icons: Record<string, typeof Play> = { upload: UploadCloud, summary: NotebookPen, quiz: TrophyIcon, mcqs: ListChecks, flashcards: Layers, short_questions: PenLine, account: UserRound };

  if (!data.documents.length) return (
    <div className="rise">
      <div className="relative overflow-hidden rounded-[26px] bg-[#14213D] px-7 py-12 text-white sm:px-12">
        <div className="dotgrid absolute inset-0 opacity-40" />
        <div className="absolute -top-20 -right-10 h-64 w-64 rounded-full bg-[#7C3AED]/35 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-bold text-violet-300">{greeting}, {first}</p>
          <h1 className="mt-3 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">Your library is empty, which makes this the easy part.</h1>
          <p className="mt-4 text-[16px] leading-relaxed text-white/70">Upload one lecture PDF and Learnify will read it, show you what it found, then build a summary, MCQs and flashcards from it.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={() => go("upload")} className="btn-primary !px-6 !py-3.5"><UploadCloud size={18} /> Upload your first PDF</button>
            <button onClick={() => go("upload")} className="rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/10">Or start with a sample lecture</button>
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-3">
        {[[NotebookPen, "#2563EB", "Summaries", "Quick, detailed, or exam notes from the same document."],
          [Play, "#7C3AED", "Timed quizzes", "Ten questions, instant scoring, explained answers."],
          [Layers, "#D97706", "Flashcards", "With a revision pile for whatever doesn't stick."]].map(([I, c, t, b]) => {
          const Icon = I as typeof Play;
          return <div key={t as string} className="card-x p-6"><span className="grid h-11 w-11 place-items-center rounded-2xl text-white" style={{ background: c as string }}><Icon size={20} /></span>
            <h3 className="mt-4 font-semibold text-[#14213D]">{t as string}</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-500">{b as string}</p></div>;
        })}
      </div>
    </div>
  );

  return (
    <div className="rise space-y-8">
      <div className="relative overflow-hidden rounded-[26px] bg-[#14213D] px-7 py-8 text-white sm:px-9">
        <div className="dotgrid absolute inset-0 opacity-40" />
        <div className="absolute -top-20 right-16 h-56 w-56 rounded-full bg-[#2563EB]/40 blur-3xl" />
        <div className="absolute -right-6 -bottom-20 h-56 w-56 rounded-full bg-[#7C3AED]/35 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-7">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-sm font-bold text-violet-300"><Flame size={15} /> {greeting}, {first}</p>
            <h1 className="mt-2.5 text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]">
              {latest ? `“${latest.title}” is ready when you are.` : "Ready to revise?"}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-white/70">
              {avg !== null
                ? `You're averaging ${avg}% across ${data.attempts.length} quiz${data.attempts.length > 1 ? "zes" : ""}. A short set now beats a long re-read tonight.`
                : "You haven't sat a quiz yet. Ten questions is the fastest way to find out what you actually remember."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => latest && open(latest.id, "quiz")} className="btn-primary !py-3"><Play size={17} /> Quiz me</button>
            <button onClick={() => go("upload")} className="rounded-xl border border-white/25 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">Upload new PDF</button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Files, c: "#2563EB", bg: "#EFF6FF", n: data.documents.length, l: "Lectures in your library", s: `${data.documents.reduce((a, d) => a + d.pageCount, 0)} pages read for you` },
          { icon: NotebookPen, c: "#7C3AED", bg: "#F5F3FF", n: data.summaryCount, l: "Summaries generated", s: `${data.materialCount} study materials in total` },
          { icon: ListChecks, c: "#D97706", bg: "#FFFBEB", n: data.attempts.length, l: "Quizzes attempted", s: `${data.attempts.reduce((a, b) => a + b.totalQuestions, 0)} questions answered` },
          { icon: TrendingUp, c: "#059669", bg: "#ECFDF5", n: avg !== null ? `${avg}%` : "—", l: "Average quiz score", s: data.attempts.length ? `Best so far: ${Math.round(Math.max(...data.attempts.map((a) => a.percentage)))}%` : "Sit a quiz to start the trend" },
        ].map((s) => (
          <div key={s.l} className="card-x p-6 transition hover:-translate-y-0.5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: s.bg, color: s.c }}><s.icon size={22} /></span>
            <p className="display mt-5 text-[34px] leading-none font-extrabold tracking-tight text-[#14213D]">{s.n}</p>
            <p className="mt-2 text-sm font-bold text-slate-700">{s.l}</p>
            <p className="mt-1 text-[13px] text-slate-400">{s.s}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#14213D]">Recently uploaded</h2>
            <button onClick={() => go("library")} className="flex items-center gap-1.5 text-sm font-bold text-[#2563EB]">Whole library <ArrowRight size={15} /></button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {data.documents.slice(0, 4).map((d) => <DocCard key={d.id} doc={d} open={open} />)}
          </div>
          <h2 className="mt-8 mb-4 text-lg font-semibold text-[#14213D]">Quick actions</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {[[UploadCloud, "Upload a PDF", () => go("upload")],
              [Layers, "Flashcard session", () => latest && open(latest.id, "flashcards")],
              [Target2, "Exam notes", () => latest && open(latest.id, "summary")]].map(([I, t, fn]) => {
              const Icon = I as typeof Play;
              return <button key={t as string} onClick={fn as () => void} className="card-x flex items-center gap-3 p-4 text-left text-sm font-bold text-[#14213D] transition hover:-translate-y-0.5 hover:border-blue-300">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#2563EB]"><Icon size={18} /></span>{t as string}</button>;
            })}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="card-x p-6">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold text-[#14213D]">Quiz performance</h2>
              <span className="text-xs font-bold text-slate-400">last {trend.length || 0}</span>
            </div>
            {trend.length ? (
              <>
                <div className="mt-6 flex h-36 items-end gap-2.5">
                  {trend.map((a) => (
                    <div key={a.id} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-[11px] font-extrabold text-slate-500">{Math.round(a.percentage)}</span>
                      <div title={`${Math.round(a.percentage)}% · ${fmtDate(a.completedAt)}`}
                        className="w-full rounded-t-lg transition-all group-hover:opacity-80"
                        style={{ height: `${Math.max(6, a.percentage * 0.72)}%`, background: a.percentage >= 75 ? "#059669" : a.percentage >= 50 ? "#2563EB" : "#F59E0B" }} />
                      <span className="text-[10px] font-semibold text-slate-400">{new Date(a.completedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-5 border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-500">
                  {trend.length > 1 && trend[trend.length - 1].percentage >= trend[0].percentage
                    ? "Trending the right way. Spaced short quizzes do this better than one long cram."
                    : "Scores wobble between lectures — that's normal, and it's information about where to aim next."}
                </p>
              </>
            ) : <p className="mt-3 text-sm leading-relaxed text-slate-500">Your scores will chart themselves here once you&apos;ve sat a quiz.</p>}
          </section>

          <section className="card-x p-6">
            <h2 className="text-[15px] font-semibold text-[#14213D]">Recent activity</h2>
            <ol className="relative mt-5 space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[17px] before:w-px before:bg-slate-200">
              {data.activities.slice(0, 7).map((a) => {
                const Icon = icons[a.kind] ?? Sparkles;
                return (
                  <li key={a.id} className="relative flex gap-3.5">
                    <span className="z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-50 text-[#2563EB] ring-4 ring-white"><Icon size={16} /></span>
                    <div className="min-w-0 pt-1">
                      {a.documentId ? (
                        <button onClick={() => open(a.documentId!)} className="text-left text-sm leading-snug font-semibold text-slate-700 hover:text-[#2563EB]">{a.label}</button>
                      ) : <p className="text-sm leading-snug font-semibold text-slate-700">{a.label}</p>}
                      <p className="mt-0.5 text-xs text-slate-400">{ago(a.createdAt)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------- upload -------------------------------- */

type UploadResult = { document: DocItem; preview: { terms: string[]; definitions: number; sentences: number; excerpt: string } };

function Upload({ data, notify, refresh, open, gemini }: {
  data: LibraryData; notify: (m: string) => void; refresh: () => void;
  open: (id: number, t?: Tab) => void; gemini: boolean;
}) {
  const [mode, setMode] = useState<"pdf" | "paste" | "sample">("pdf");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [drag, setDrag] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  function pick(f?: File | null) {
    setError("");
    if (!f) return;
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") return setError("That's not a PDF. Learnify reads lecture PDFs — or you can paste the text instead, using the tab above.");
    if (f.size > 4 * 1048576) return setError(`That PDF is ${fmtSize(f.size)}. The deployed limit is 4 MB, so splitting the lecture or compressing it should do it.`);
    setFile(f); setPreviewUrl(URL.createObjectURL(f));
    if (!title) setTitle(f.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim());
  }

  function uploadPdf() {
    if (!file) return;
    setError(""); setProgress(0); setBusy("Uploading your lecture…");
    const form = new FormData();
    form.set("file", file); form.set("title", title); form.set("subject", subject);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents");
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const p = Math.round((e.loaded / e.total) * 100);
      setProgress(p);
      if (p >= 100) setBusy("Extracting text on the server…");
    };
    xhr.onload = () => {
      setProgress(null); setBusy("");
      let body: UploadResult & { error?: string } = {} as UploadResult;
      try { body = JSON.parse(xhr.responseText); } catch { /* handled below */ }
      if (xhr.status >= 200 && xhr.status < 300) { setResult(body); refresh(); }
      else setError(body.error || "The upload didn't go through. Please try again.");
    };
    xhr.onerror = () => { setProgress(null); setBusy(""); setError("The connection dropped mid-upload. Give it another try."); };
    xhr.send(form);
  }

  async function send(body: unknown, label: string) {
    setError(""); setBusy(label);
    try { setResult(await post<UploadResult>("/api/documents", body)); refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "That didn't work."); }
    finally { setBusy(""); }
  }

  async function generateAll() {
    if (!result) return;
    const plan = [["summary_detailed", 10, "Writing the detailed summary"], ["mcqs", 10, "Writing 10 MCQs"], ["flashcards", 12, "Building the flashcard deck"]] as const;
    for (const [type, count, label] of plan) {
      setBusy(label + "…");
      try { await post("/api/generate", { documentId: result.document.id, type, count }); setSteps((s) => [...s, label]); }
      catch { /* the workspace will let them retry that one */ }
    }
    setBusy(""); refresh();
    notify("Summary, quiz questions and flashcards are ready in your workspace.");
    open(result.document.id, "summary");
  }

  if (result) {
    const d = result.document;
    return (
      <div className="rise">
        <div className="card-x overflow-hidden">
          <div className="flex flex-wrap items-center gap-4 bg-emerald-600 px-7 py-6 text-white">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20"><CircleCheck size={24} /></span>
            <div className="min-w-[220px] flex-1">
              <h1 className="text-xl font-bold tracking-tight">Lecture read successfully</h1>
              <p className="mt-1 text-sm text-emerald-50/90">“{d.title}” is in your library. Here&apos;s exactly what Learnify found in it.</p>
            </div>
            <button onClick={() => { setResult(null); setFile(null); setSteps([]); setText(""); setTitle(""); }} className="rounded-xl border border-white/35 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10">Upload another</button>
          </div>
          <div className="grid gap-px bg-slate-100 sm:grid-cols-4">
            {[[d.pageCount, "pages"], [d.wordCount.toLocaleString(), "words extracted"], [result.preview.sentences, "usable sentences"], [result.preview.definitions, "definitions found"]].map(([n, l]) => (
              <div key={l} className="bg-white px-6 py-5">
                <p className="display text-[28px] leading-none font-extrabold text-[#14213D]">{n}</p>
                <p className="mt-1.5 text-[11px] font-black tracking-widest text-slate-400 uppercase">{l}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-7 p-7 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <h2 className="text-[15px] font-semibold text-[#14213D]">Extracted text preview</h2>
              <p className="nice-scroll mt-3.5 max-h-72 overflow-y-auto rounded-2xl bg-slate-50 p-5 text-sm leading-[1.9] whitespace-pre-wrap text-slate-600">{result.preview.excerpt}…</p>
              <p className="mt-3 text-xs text-slate-400">{d.fileName} · {fmtSize(d.fileSize)} · this text, and only this text, is what every summary and question gets built from.</p>
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-[#14213D]">Concepts spotted</h2>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {result.preview.terms.map((t) => <span key={t} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12.5px] font-semibold text-slate-700">{t}</span>)}
              </div>
              <div className="mt-7 rounded-2xl bg-[#14213D] p-6 text-white">
                <h3 className="font-semibold">Generate your learning materials</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  One click makes the detailed summary, ten MCQs and a flashcard deck. {gemini ? "Google Gemini will write them from this lecture." : "Learnify's built-in engine will build them from this lecture's own sentences."}
                </p>
                {steps.length > 0 && (
                  <ul className="mt-4 space-y-2 text-sm font-semibold text-emerald-300">
                    {steps.map((s) => <li key={s} className="flex items-center gap-2"><Check size={15} /> {s}</li>)}
                  </ul>
                )}
                <button className="btn-primary mt-5 w-full !py-3.5" disabled={Boolean(busy)} onClick={generateAll}>
                  {busy ? <Spinner label={busy} /> : <><Sparkles size={17} /> Generate everything</>}
                </button>
                <button className="mt-3 w-full rounded-xl border border-white/25 py-3 text-sm font-bold text-white hover:bg-white/10" onClick={() => open(d.id)}>
                  Open workspace and choose myself
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rise mx-auto max-w-4xl">
      <h1 className="text-[28px] font-bold tracking-tight text-[#14213D]">Add a lecture</h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-500">
        Your lecturer&apos;s PDF is the best input. Pasting notes works too, and there are labelled samples if you just want to see the workflow.
      </p>
      <div className="mt-7 grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1">
        {([["pdf", "Upload PDF", UploadCloud], ["paste", "Paste text", PenLine], ["sample", "Sample lectures", BookOpenCheck]] as const).map(([m, l, Icon]) => (
          <button key={m} onClick={() => { setMode(m); setError(""); }}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${mode === m ? "bg-white text-[#14213D] shadow-sm" : "text-slate-500 hover:text-[#14213D]"}`}>
            <Icon size={16} className={mode === m ? "text-[#2563EB]" : ""} /> <span className="hidden sm:inline">{l}</span><span className="sm:hidden">{l.split(" ")[0]}</span>
          </button>
        ))}
      </div>

      {error && <p className="pop mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm leading-relaxed font-medium text-rose-800">{error}</p>}

      {mode === "pdf" && (
        <div className="mt-6 space-y-5">
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
            onClick={() => !file && input.current?.click()}
            className={`relative overflow-hidden rounded-[26px] border-2 border-dashed p-8 text-center transition sm:p-12 ${
              drag ? "border-[#2563EB] bg-blue-50" : file ? "border-slate-200 bg-white" : "cursor-pointer border-slate-300 bg-white hover:border-[#2563EB]/70 hover:bg-blue-50/40"}`}>
            <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
            {!file ? (
              <>
                <span className={`mx-auto grid h-20 w-20 place-items-center rounded-[24px] text-white shadow-lg transition ${drag ? "scale-110 bg-[#7C3AED]" : "bg-gradient-to-br from-[#2563EB] to-[#7C3AED]"}`}>
                  <UploadCloud size={36} />
                </span>
                <h2 className="mt-6 text-xl font-semibold text-[#14213D]">{drag ? "Let go — we've got it" : "Drag your lecture PDF here"}</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">Slides, lecture notes, a textbook chapter — anything with selectable text, up to 4 MB.</p>
                <span className="btn-primary mt-6 inline-flex">Browse files</span>
                <p className="mt-5 text-xs text-slate-400">Scanned, image-only PDFs won&apos;t have text to read, and Learnify will tell you plainly rather than guessing.</p>
              </>
            ) : (
              <div className="grid items-start gap-6 text-left sm:grid-cols-[1fr_1.15fr]">
                <div>
                  <div className="flex items-start gap-3.5">
                    <span className="grid h-13 w-13 shrink-0 place-items-center rounded-2xl bg-rose-100 p-3 text-rose-600"><FileText size={26} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold break-words text-[#14213D]">{file.name}</p>
                      <p className="mt-1 text-sm text-slate-500">{fmtSize(file.size)} · PDF</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); setFile(null); setPreviewUrl(""); }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"><X size={18} /></button>
                  </div>
                  {progress !== null && (
                    <div className="mt-6">
                      <div className="flex justify-between text-xs font-bold text-slate-500"><span>{busy}</span><span>{progress}%</span></div>
                      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] transition-all duration-200" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}
                  <p className="mt-6 flex items-center gap-2 text-[13px] font-semibold text-emerald-700"><CircleCheck size={15} /> Format and size look good. The server checks again, properly.</p>
                  <button onClick={(e) => { e.stopPropagation(); input.current?.click(); }} className="mt-3 text-sm font-bold text-[#2563EB]">Choose a different file</button>
                </div>
                {previewUrl && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <p className="bg-slate-50 px-4 py-2.5 text-[11px] font-black tracking-widest text-slate-500 uppercase">Document preview</p>
                    <iframe src={`${previewUrl}#toolbar=0&navpanes=0`} title="PDF preview" className="h-72 w-full bg-white" />
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="card-x grid gap-5 p-6 sm:grid-cols-2">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Lecture title</span>
              <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="We'll read it from the PDF if you leave this" /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Subject or module</span>
              <input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Operating Systems" list="subjects" />
              <datalist id="subjects">{[...new Set(data.documents.map((d) => d.subject))].map((s) => <option key={s} value={s} />)}</datalist></label>
          </div>
          <button className="btn-primary w-full !py-4 !text-[15px]" disabled={!file || progress !== null} onClick={uploadPdf}>
            {progress !== null ? <Spinner label={busy} /> : <><Sparkles size={18} /> Extract text and continue</>}
          </button>
        </div>
      )}

      {mode === "paste" && (
        <div className="card-x mt-6 space-y-5 p-7">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Title</span>
              <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Week 6 — Memory management" /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Subject or module</span>
              <input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Operating Systems" /></label>
          </div>
          <label className="block">
            <span className="mb-1.5 flex justify-between text-sm font-semibold text-[#14213D]">Lecture text
              <span className={`font-bold ${text.trim().split(/\s+/).filter(Boolean).length >= 120 ? "text-emerald-600" : "text-slate-400"}`}>
                {text.trim() ? text.trim().split(/\s+/).length.toLocaleString() : 0} words
              </span></span>
            <textarea rows={13} value={text} onChange={(e) => setText(e.target.value)} className="field resize-y leading-[1.85]"
              placeholder="Paste your lecture notes, transcript, or the text from a scanned PDF. Headings on their own lines help Learnify keep the structure, and 120 words is the minimum worth building questions from." />
          </label>
          <button className="btn-primary w-full !py-4 !text-[15px]" disabled={Boolean(busy)}
            onClick={() => send({ kind: "paste", title, subject, text }, "Reading your notes…")}>
            {busy ? <Spinner label={busy} /> : <><Sparkles size={18} /> Use this text</>}
          </button>
        </div>
      )}

      {mode === "sample" && (
        <div className="mt-6">
          <p className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-900">
            These are real lecture texts we wrote for demonstrations, and they stay labelled <b>SAMPLE</b> in your library. Everything generated from them still goes through the same pipeline as your own PDFs.
          </p>
          <div className="grid gap-5 sm:grid-cols-3">
            {data.samples.map((s) => (
              <article key={s.id} className="card-x flex flex-col overflow-hidden">
                <DocCover doc={{ id: 0, title: s.title, subject: s.subject, sourceKind: "sample" } as DocItem} className="h-32" />
                <div className="flex flex-1 flex-col p-5">
                  <p className="flex-1 text-sm leading-relaxed text-slate-600">{s.blurb}</p>
                  <p className="mt-3 text-xs font-bold text-slate-400">{s.pages} pages</p>
                  <button disabled={Boolean(busy)} className="btn-primary mt-4 w-full"
                    onClick={() => send({ kind: "sample", sampleId: s.id }, "Loading the sample…")}>
                    {busy ? <Spinner label="Loading…" /> : "Use this lecture"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- library -------------------------------- */

function Library({ data, open, go, notify, refresh }: {
  data: LibraryData; open: (id: number, t?: Tab) => void; go: (s: Section) => void;
  notify: (m: string) => void; refresh: () => void;
}) {
  const [q, setQ] = useState("");
  const [when, setWhen] = useState("all");
  const [subject, setSubject] = useState("all");
  const [sort, setSort] = useState("new");
  const subjects = [...new Set(data.documents.map((d) => d.subject))];

  const docs = useMemo(() => {
    const cutoff = when === "week" ? Date.now() - 7 * 864e5 : when === "month" ? Date.now() - 30 * 864e5 : 0;
    return data.documents
      .filter((d) => new Date(d.createdAt).getTime() >= cutoff)
      .filter((d) => subject === "all" || d.subject === subject)
      .filter((d) => `${d.title} ${d.subject} ${d.fileName} ${d.excerpt ?? ""}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => sort === "old" ? +new Date(a.createdAt) - +new Date(b.createdAt)
        : sort === "title" ? a.title.localeCompare(b.title)
        : sort === "score" ? (b.bestScore ?? -1) - (a.bestScore ?? -1)
        : +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [data.documents, q, when, subject, sort]);

  async function remove(d: DocItem) {
    if (!window.confirm(`Delete “${d.title}”? Its summaries, questions, flashcards and quiz attempts go with it.`)) return;
    try { await api(`/api/documents?id=${d.id}`, { method: "DELETE" }); notify("Deleted from your library."); refresh(); }
    catch (e) { notify(e instanceof Error ? e.message : "Couldn't delete that."); }
  }

  return (
    <div className="rise">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-[#14213D]">My library</h1>
          <p className="mt-1.5 text-[15px] text-slate-500">{data.documents.length} lecture{data.documents.length === 1 ? "" : "s"} · {data.materialCount} study materials · {data.attempts.length} quiz attempts, all kept for you.</p>
        </div>
        <button onClick={() => go("upload")} className="btn-primary"><Plus size={16} /> Add a lecture</button>
      </div>

      <div className="card-x mt-7 flex flex-wrap items-center gap-3 p-3.5">
        <span className="relative min-w-[220px] flex-1">
          <Search size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="field !border-transparent !bg-slate-50 !pl-10" placeholder="Search titles, subjects, or the lecture text…" />
        </span>
        <span className="flex gap-1 rounded-xl bg-slate-100 p-1">
          {[["all", "All time"], ["week", "7 days"], ["month", "30 days"]].map(([v, l]) => (
            <button key={v} onClick={() => setWhen(v)} className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-bold transition ${when === v ? "bg-white text-[#14213D] shadow-sm" : "text-slate-500"}`}>
              {v === "all" && <CalendarDays size={14} />}{l}
            </button>
          ))}
        </span>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="field !w-auto !py-2.5 font-semibold">
          <option value="all">All subjects</option>
          {subjects.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="field !w-auto !py-2.5 font-semibold">
          <option value="new">Newest first</option><option value="old">Oldest first</option>
          <option value="title">Title A–Z</option><option value="score">Best quiz score</option>
        </select>
      </div>

      {docs.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {docs.map((d) => <DocCard key={d.id} doc={d} open={open} onDelete={remove} />)}
        </div>
      ) : (
        <div className="mt-6">
          <Empty icon={<Search size={24} />} title={data.documents.length ? "Nothing matches that" : "Your library is empty"}
            body={data.documents.length ? "Try a shorter search, or clear the date and subject filters." : "Upload a lecture PDF and everything Learnify builds from it will live here."}
            action={data.documents.length
              ? <button className="btn-ghost" onClick={() => { setQ(""); setWhen("all"); setSubject("all"); }}>Clear filters</button>
              : <button className="btn-primary" onClick={() => go("upload")}><UploadCloud size={16} /> Upload a lecture</button>} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------- profile -------------------------------- */

function Profile({ user, setUser, data, notify, logout, gemini }: {
  user: User; setUser: (u: User) => void; data: LibraryData;
  notify: (m: string) => void; logout: () => void; gemini: boolean;
}) {
  const [f, setF] = useState({ fullName: user.fullName, university: user.university, fieldOfStudy: user.fieldOfStudy });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState("");
  const avg = data.attempts.length ? Math.round(data.attempts.reduce((a, b) => a + b.percentage, 0) / data.attempts.length) : null;

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try { await fn(); } catch (e) { notify(e instanceof Error ? e.message : "That didn't work."); }
    finally { setBusy(""); }
  }

  return (
    <div className="rise grid gap-6 lg:grid-cols-[.85fr_1.4fr]">
      <aside className="space-y-6">
        <section className="overflow-hidden rounded-[24px] bg-[#14213D] text-white">
          <div className="dotgrid relative px-7 pt-9 pb-7">
            <Avatar name={user.fullName} size={76} />
            <h1 className="mt-5 text-2xl font-bold tracking-tight">{user.fullName}</h1>
            <p className="mt-1.5 text-sm text-white/65">{user.email}</p>
            {(user.university || user.fieldOfStudy) && <p className="mt-3 text-sm font-semibold text-violet-200">{[user.fieldOfStudy, user.university].filter(Boolean).join(" · ")}</p>}
            <p className="mt-4 text-xs font-semibold text-white/45">Studying with Learnify since {fmtDate(user.createdAt)}</p>
          </div>
          <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10">
            {[[data.documents.length, "lectures"], [data.attempts.length, "quizzes"], [avg !== null ? `${avg}%` : "—", "average"]].map(([n, l]) => (
              <div key={l} className="px-4 py-5 text-center">
                <p className="display text-xl font-extrabold">{n}</p>
                <p className="mt-1 text-[10px] font-black tracking-widest text-white/45 uppercase">{l}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="card-x p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[#14213D]"><Sparkles size={16} className="text-[#7C3AED]" /> AI connection</h2>
          {gemini ? (
            <p className="mt-3 text-sm leading-relaxed text-slate-600"><b className="text-emerald-700">Google Gemini is connected.</b> Materials get written by Gemini from your lecture text, with the built-in engine as a fallback if the API can&apos;t be reached.</p>
          ) : (
            <>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                No Gemini key is configured in this environment, so Learnify&apos;s <b className="text-[#14213D]">built-in study engine</b> is building everything from your lectures&apos; own sentences — and labelling it as such.
              </p>
              <p className="mt-3 rounded-xl bg-slate-50 p-4 font-mono text-[12.5px] leading-relaxed text-slate-700">
                GEMINI_API_KEY=…<br />GEMINI_MODEL=gemini-2.5-flash
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-slate-500">Set those on the server and Learnify switches to Gemini automatically. The key never reaches the browser.</p>
            </>
          )}
        </section>
      </aside>

      <div className="space-y-6">
        <form className="card-x p-7" onSubmit={(e) => { e.preventDefault(); run("profile", async () => {
          const r = await post<{ user: User }>("/api/profile", f); setUser(r.user); notify("Profile updated.");
        }); }}>
          <h2 className="text-lg font-semibold text-[#14213D]">Your details</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Full name</span>
              <input className="field" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} required /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Email</span>
              <input className="field !bg-slate-50 text-slate-500" value={user.email} disabled /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">University</span>
              <input className="field" value={f.university} onChange={(e) => setF({ ...f, university: e.target.value })} placeholder="Northbridge University" /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Field of study</span>
              <input className="field" value={f.fieldOfStudy} onChange={(e) => setF({ ...f, fieldOfStudy: e.target.value })} placeholder="Computer Science, Year 3" /></label>
          </div>
          <button className="btn-primary mt-6" disabled={busy === "profile"}>{busy === "profile" ? <Spinner label="Saving…" /> : "Save changes"}</button>
        </form>

        <form className="card-x p-7" onSubmit={(e) => { e.preventDefault(); run("password", async () => {
          await post("/api/profile", { action: "password", ...pw }); setPw({ current: "", next: "", confirm: "" }); notify("Password changed. Your other sessions stay signed in.");
        }); }}>
          <h2 className="text-lg font-semibold text-[#14213D]">Change password</h2>
          <p className="mt-1.5 text-sm text-slate-500">At least eight characters, with letters and a number. The demo account has a random password, so this won&apos;t work there — create your own account instead.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {([["current", "Current password"], ["next", "New password"], ["confirm", "Confirm new"]] as const).map(([k, l]) => (
              <label key={k} className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">{l}</span>
                <input type="password" required className="field" value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} autoComplete={k === "current" ? "current-password" : "new-password"} /></label>
            ))}
          </div>
          <button className="btn-ghost mt-6" disabled={busy === "password"}>{busy === "password" ? <Spinner label="Updating…" /> : "Update password"}</button>
        </form>

        <section className="card-x flex flex-wrap items-center gap-5 p-7">
          <div className="min-w-[220px] flex-1">
            <h2 className="text-lg font-semibold text-[#14213D]">Sign out</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">Your library, notes and quiz history stay exactly where they are.</p>
          </div>
          <button onClick={logout} className="rounded-xl border-[1.5px] border-rose-200 bg-rose-50 px-5 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-100">
            <span className="flex items-center gap-2"><LogOut size={16} /> Log out</span>
          </button>
        </section>
      </div>
    </div>
  );
}
