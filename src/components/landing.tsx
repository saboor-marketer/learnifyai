"use client";
import { useState } from "react";
import {
  ArrowRight, BookOpenCheck, Check, ChevronRight, CircleCheck, Clock3, Download, Eye, EyeOff,
  FileText, Layers, Library, ListChecks, Lock, Mail, NotebookPen, PenLine, Play, ScanText,
  ShieldCheck, Sparkles, Target, Timer, UploadCloud, X, Zap,
} from "lucide-react";
import { Avatar, Logo, post, Spinner, type User } from "./shared";

type AuthMode = "login" | "register" | "forgot";

/* ================================ LANDING ================================ */

export function Landing({ onAuth, onDemo, demoBusy, user, onDashboard }: {
  onAuth: (m: AuthMode) => void; onDemo: () => void; demoBusy: boolean;
  user: User | null; onDashboard: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const quiz = {
    q: "A context switch is best described as…",
    options: ["Saving one process's state and restoring another's", "Copying a program from disk into the heap", "Giving every process the same priority"],
    correct: 0,
  };
  const go = () => (user ? onDashboard() : onAuth("register"));

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAFC]">
      {/* nav */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 lg:flex">
            <a href="#how" className="transition hover:text-[#14213D]">How it works</a>
            <a href="#tools" className="transition hover:text-[#14213D]">Study tools</a>
            <a href="#grounded" className="transition hover:text-[#14213D]">Grounded in your PDF</a>
            <a href="#who" className="transition hover:text-[#14213D]">Who it&apos;s for</a>
          </nav>
          <div className="flex items-center gap-2.5">
            {user ? (
              <button onClick={onDashboard} className="btn-primary !py-2.5">Open dashboard <ArrowRight size={16} /></button>
            ) : (
              <>
                <button onClick={() => onAuth("login")} className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-[#14213D] transition hover:bg-slate-100 sm:block">Sign in</button>
                <button onClick={() => onAuth("register")} className="btn-primary !py-2.5">Get started <ArrowRight size={16} /></button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="dotgrid-dark relative">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_78%_8%,rgba(124,58,237,.13),transparent_70%),radial-gradient(50%_45%_at_8%_20%,rgba(37,99,235,.12),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-14 pb-20 lg:grid-cols-[1.02fr_.98fr] lg:px-8 lg:pt-20 lg:pb-24">
          <div className="rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1.5 text-xs font-bold text-[#7C3AED]">
              <Sparkles size={13} /> Upload. Understand. Learn smarter.
            </span>
            <h1 className="mt-6 text-[42px] leading-[1.06] font-bold tracking-tight text-[#14213D] sm:text-6xl xl:text-[68px]">
              Turn your lectures into{" "}
              <span className="relative whitespace-nowrap text-[#2563EB]">smart
                <svg className="absolute -bottom-1 left-0 w-full" height="9" viewBox="0 0 200 9" preserveAspectRatio="none"><path d="M2 7C60 2 140 2 198 6" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" fill="none" /></svg>
              </span>{" "}learning.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              Drop in a lecture PDF and Learnify reads it, then builds the things you actually revise from —
              summaries, exam notes, MCQs, flashcards and timed quizzes, all drawn from your lecturer&apos;s own words.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button onClick={go} className="btn-primary !px-6 !py-3.5 !text-[15px]">
                <UploadCloud size={18} /> Upload a lecture PDF
              </button>
              <button onClick={onDemo} disabled={demoBusy} className="btn-ghost !px-6 !py-3.5 !text-[15px]">
                {demoBusy ? <Spinner label="Opening the demo…" /> : <><Play size={17} className="text-[#7C3AED]" /> Explore the live demo</>}
              </button>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-slate-600">
              {[["No card needed", Check], ["Up to 4 MB per PDF", FileText], ["Your files stay private", Lock]].map(([t, Icon]) => {
                const I = Icon as typeof Check;
                return <span key={t as string} className="flex items-center gap-2 font-medium"><I size={16} className="text-emerald-600" />{t as string}</span>;
              })}
            </div>
            <div className="mt-10 hidden items-center gap-3.5 sm:flex">
              <span className="flex -space-x-2.5">
                {["Amina Rahman", "Jonas Keller", "Priya Nair", "Tom Osei"].map((n) => (
                  <span key={n} className="rounded-full ring-[2.5px] ring-[#F8FAFC]"><Avatar name={n} size={34} /></span>
                ))}
              </span>
              <p className="max-w-[290px] text-[13px] leading-snug text-slate-500">
                <b className="text-[#14213D]">Made for exam week,</b> when the slides are long and the night is short.
              </p>
            </div>
          </div>

          {/* product scene */}
          <div className="rise relative mx-auto w-full max-w-[540px]" style={{ animationDelay: ".12s" }}>
            <div className="absolute -inset-6 rounded-[36px] bg-gradient-to-br from-blue-200/50 via-violet-200/40 to-transparent blur-2xl" />
            <div className="relative rounded-[26px] border border-slate-200 bg-white shadow-[0_40px_80px_-35px_rgba(20,33,61,.45)]">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5">
                <span className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-rose-400" /><i className="h-2.5 w-2.5 rounded-full bg-amber-400" /><i className="h-2.5 w-2.5 rounded-full bg-emerald-400" /></span>
                <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#14213D]">Processes and CPU Scheduling</p>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">14 pages read</span>
              </div>
              <div className="flex gap-1.5 overflow-hidden px-5 pt-4">
                {["AI Summary", "MCQs", "Quiz", "Flashcards"].map((t, i) => (
                  <span key={t} className={`rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap ${i === 0 ? "bg-[#14213D] text-white" : "bg-slate-100 text-slate-500"}`}>{t}</span>
                ))}
              </div>
              <div className="px-5 pt-4 pb-6">
                <p className="display text-[15px] font-semibold text-[#14213D]">Context Switching</p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">
                  A context switch saves the state of the process that was running and restores the next one.
                  It is pure overhead — the system does no useful work while switching, and the incoming process
                  finds a cache full of someone else&apos;s data.
                </p>
                <div className="mt-4 space-y-2">
                  {[["Exam focus", "Be able to define the process control block in one sentence."], ["Key distinction", "Waiting time is time in the ready queue, not time running."]].map(([k, v]) => (
                    <div key={k} className="flex gap-2.5 rounded-xl bg-blue-50/70 px-3.5 py-2.5 text-[12.5px] leading-snug">
                      <Target size={15} className="mt-0.5 shrink-0 text-[#2563EB]" />
                      <p><b className="text-[#14213D]">{k}:</b> <span className="text-slate-600">{v}</span></p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {["Ready queue", "Time quantum", "Convoy effect", "Aging", "PCB"].map((t) => (
                    <span key={t} className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{t}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* try-it quiz */}
            <div className="relative z-10 -mt-3 ml-auto w-[92%] rounded-[22px] border border-slate-200 bg-white p-5 shadow-[0_30px_60px_-28px_rgba(20,33,61,.5)] sm:-mt-8 sm:w-[82%]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[11px] font-black tracking-[.12em] text-[#7C3AED] uppercase"><ListChecks size={14} /> Try one now</span>
                <span className="flex items-center gap-1 text-xs font-semibold text-slate-400"><Timer size={13} /> Question 4 of 10</span>
              </div>
              <p className="display mt-2.5 text-[15px] font-semibold text-[#14213D]">{quiz.q}</p>
              <div className="mt-3 space-y-2">
                {quiz.options.map((o, i) => {
                  const state = picked === null ? "" : i === quiz.correct ? "right" : i === picked ? "wrong" : "dim";
                  return (
                    <button key={o} onClick={() => setPicked(i)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border-[1.5px] px-3.5 py-2.5 text-left text-[13px] font-medium transition ${
                        state === "right" ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                        : state === "wrong" ? "border-rose-400 bg-rose-50 text-rose-900"
                        : state === "dim" ? "border-slate-200 text-slate-400"
                        : "border-slate-200 text-slate-700 hover:border-[#2563EB] hover:bg-blue-50/50"}`}>
                      <span className="display grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-slate-100 text-[11px] font-bold">{"ABC"[i]}</span>
                      <span className="flex-1">{o}</span>
                      {state === "right" && <CircleCheck size={17} className="text-emerald-600" />}
                      {state === "wrong" && <X size={16} className="text-rose-500" />}
                    </button>
                  );
                })}
              </div>
              {picked !== null && (
                <p className="pop mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12.5px] leading-snug text-slate-600">
                  {picked === quiz.correct ? <b className="text-emerald-700">Exactly right. </b> : <b className="text-rose-600">Not quite. </b>}
                  The lecture calls switching “pure overhead, because the system does no useful work for any user while it is switching.”
                </p>
              )}
            </div>

            <div className="floaty absolute top-16 -left-4 hidden items-center gap-2.5 rounded-2xl border border-slate-200 bg-white py-2.5 pr-4 pl-2.5 shadow-xl md:flex" style={{ "--r": "-4deg" } as React.CSSProperties}>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-100 text-rose-600"><FileText size={18} /></span>
              <span className="text-xs leading-tight"><b className="block text-[#14213D]">lecture-04.pdf</b><span className="text-slate-400">1,399 words extracted</span></span>
            </div>
          </div>
        </div>

        <div className="relative border-y border-slate-200/80 bg-white py-4">
          <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
            <div className="ticker flex shrink-0 gap-10 pr-10">
              {[...Array(2)].flatMap((_, k) => ["Operating Systems", "Cell Biology", "Marketing", "Thermodynamics", "Microeconomics", "Data Structures", "Anatomy", "Contract Law", "Organic Chemistry", "Statistics"].map((s) => (
                <span key={k + s} className="display flex items-center gap-10 text-sm font-semibold whitespace-nowrap text-slate-400">{s}<span className="h-1.5 w-1.5 rounded-full bg-violet-300" /></span>
              )))}
            </div>
          </div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 lg:px-8">
        <p className="text-xs font-black tracking-[.18em] text-[#2563EB] uppercase">How it works</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-[#14213D] sm:text-4xl">From a 60-slide deck to a quiz you can sit, in about a minute.</h2>
        <div className="relative mt-12 grid gap-6 md:grid-cols-3">
          <div className="absolute top-8 right-[16%] left-[16%] hidden border-t-2 border-dashed border-slate-300 md:block" />
          {[
            { n: "01", icon: UploadCloud, c: "#2563EB", t: "Upload the lecture", b: "Drag in the PDF your lecturer posted. Learnify checks it's really a PDF, extracts the text on the server, and shows you exactly what it read — pages, words and the concepts it found." },
            { n: "02", icon: Sparkles, c: "#7C3AED", t: "Pick what you need", b: "A two-minute summary, exam notes, 10 MCQs, a deck of flashcards or short-answer questions. Every request is grounded in your document, so nothing wanders off into general knowledge." },
            { n: "03", icon: BookOpenCheck, c: "#059669", t: "Revise, then prove it", b: "Flip cards, sit a timed quiz, get scored explanations for every miss, and download any of it as a tidy PDF. Your library remembers it all for next week." },
          ].map((s) => (
            <article key={s.n} className="relative">
              <span className="relative z-10 grid h-16 w-16 place-items-center rounded-2xl text-white shadow-lg" style={{ background: s.c }}>
                <s.icon size={27} />
              </span>
              <span className="display absolute top-1 right-2 text-6xl font-extrabold text-slate-200/90">{s.n}</span>
              <h3 className="mt-6 text-lg font-semibold text-[#14213D]">{s.t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{s.b}</p>
            </article>
          ))}
        </div>
      </section>

      {/* tools bento */}
      <section id="tools" className="scroll-mt-20 bg-[#14213D] py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-black tracking-[.18em] text-violet-300 uppercase">One lecture, seven tools</p>
              <h2 className="mt-3 max-w-xl text-3xl font-bold tracking-tight text-white sm:text-4xl">A workspace that follows how you actually revise.</h2>
            </div>
            <button onClick={go} className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#14213D] transition hover:-translate-y-0.5">Try it on your own PDF</button>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <article className="paper rounded-3xl p-7 lg:col-span-2 lg:row-span-2">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#2563EB] text-white"><NotebookPen size={20} /></span>
              <h3 className="mt-5 text-xl font-semibold text-[#14213D]">Summaries at three depths</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                Quick for the bus ride, detailed for real understanding, and exam notes that call out definitions and the distinctions examiners love.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {[["Quick", Zap], ["Detailed", BookOpenCheck], ["Exam notes", Target]].map(([t, I]) => {
                  const Icon = I as typeof Zap;
                  return <span key={t as string} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#14213D] shadow-sm ring-1 ring-slate-200"><Icon size={13} className="text-[#2563EB]" />{t as string}</span>;
                })}
              </div>
              <blockquote className="hand mt-7 border-l-[3px] border-amber-400 pl-4 text-[17px] leading-relaxed text-slate-700">
                “Shortest job first is optimal for average waiting time — the catch is you can&apos;t know the next burst, so you predict it.”
              </blockquote>
              <p className="mt-3 pl-4 text-xs font-semibold tracking-wide text-slate-400 uppercase">From the exam notes, not from a textbook</p>
            </article>

            <article className="rounded-3xl bg-white/[.07] p-7 ring-1 ring-white/10 lg:col-span-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#7C3AED] text-white"><ListChecks size={20} /></span>
                  <h3 className="mt-5 text-xl font-semibold text-white">MCQs and a proper timed quiz</h3>
                  <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/70">5, 10, 15 or 20 questions with four plausible options, a question navigator, an optional clock, and a review that explains every answer.</p>
                </div>
                <div className="relative hidden h-24 w-24 shrink-0 sm:grid sm:place-items-center">
                  <svg viewBox="0 0 96 96" className="absolute inset-0 -rotate-90">
                    <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="9" />
                    <circle cx="48" cy="48" r="40" fill="none" stroke="#34D399" strokeWidth="9" strokeLinecap="round" strokeDasharray="251" strokeDashoffset="50" />
                  </svg>
                  <span className="display text-xl font-bold text-white">80%</span>
                </div>
              </div>
            </article>

            <article className="rounded-3xl bg-white/[.07] p-7 ring-1 ring-white/10">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-500 text-white"><Layers size={20} /></span>
              <h3 className="mt-5 text-lg font-semibold text-white">Flashcards that flip</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/70">Shuffle the deck, mark what you know, and keep a revision pile for the rest.</p>
              <div className="relative mt-6 h-20">
                <span className="absolute inset-x-3 top-2 h-16 rotate-[-4deg] rounded-xl bg-white/20" />
                <span className="absolute inset-x-1.5 top-1 h-16 rotate-[2deg] rounded-xl bg-white/40" />
                <span className="display absolute inset-x-0 top-0 grid h-16 place-items-center rounded-xl bg-white px-3 text-center text-[13px] font-semibold text-[#14213D] shadow-lg">What is the convoy effect?</span>
              </div>
            </article>

            <article className="rounded-3xl bg-white/[.07] p-7 ring-1 ring-white/10">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-600 text-white"><PenLine size={20} /></span>
              <h3 className="mt-5 text-lg font-semibold text-white">Short answers</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/70">Exam-style prompts with marks attached. Write your answer in your head first, then reveal the model one.</p>
              <span className="mt-6 inline-block rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-white/80">Q3 · 5 marks</span>
            </article>

            <article className="flex items-center gap-5 rounded-3xl bg-white p-7 lg:col-span-2">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-[#2563EB]"><Library size={20} /></span>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-[#14213D]">A library that remembers, and PDFs you can take with you</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">Search past lectures, see your best score on each, and export summaries, questions or a blank practice test.</p>
              </div>
              <Download size={22} className="ml-auto hidden shrink-0 text-slate-300 sm:block" />
            </article>
            <article className="flex items-center gap-5 rounded-3xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] p-7 lg:col-span-2">
              <Clock3 size={30} className="shrink-0 text-white/80" />
              <p className="text-[15px] leading-relaxed text-white/90">
                <b className="display text-white">The honest pitch:</b> Learnify won&apos;t learn the course for you. It removes the hour of formatting and question-writing between you and the actual studying.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* grounded */}
      <section id="grounded" className="mx-auto grid max-w-7xl scroll-mt-20 items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-8">
        <div>
          <p className="text-xs font-black tracking-[.18em] text-[#2563EB] uppercase">Grounded, not improvised</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#14213D] sm:text-4xl">If it isn&apos;t in your lecture, it shouldn&apos;t be in your quiz.</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-slate-600">
            Every generation starts from the text extracted out of your own PDF, and every MCQ explanation quotes the sentence it came from. When a Gemini key is configured, Learnify sends the lecture to Google Gemini from the server and validates the JSON that comes back. Without one, a built-in engine builds the same materials from the lecture&apos;s actual sentences — and the interface always tells you which one you&apos;re looking at.
          </p>
          <ul className="mt-7 space-y-3.5">
            {[
              [ScanText, "Scanned PDFs are called out plainly", "If a file is image-only, you'll hear about it instead of getting invented content."],
              [ShieldCheck, "Keys never reach the browser", "The Gemini key lives in server environment variables, and documents are scoped to your account on every request."],
              [Check, "Responses get validated first", "Four options, one correct answer, valid JSON — or the material doesn't ship."],
            ].map(([Icon, t, b]) => {
              const I = Icon as typeof Check;
              return (
                <li key={t as string} className="flex gap-3.5">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#2563EB]"><I size={17} /></span>
                  <p className="text-[15px] leading-relaxed"><b className="text-[#14213D]">{t as string}.</b> <span className="text-slate-600">{b as string}</span></p>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_30px_60px_-35px_rgba(20,33,61,.4)]">
          <div className="flex items-center justify-between bg-[#14213D] px-6 py-4">
            <p className="display text-sm font-semibold text-white">What Learnify read</p>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/70">lecture-04.pdf</span>
          </div>
          <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
            {[["14", "pages"], ["1,399", "words"], ["29", "definitions"]].map(([n, l]) => (
              <div key={l} className="px-5 py-5 text-center">
                <p className="display text-2xl font-bold text-[#14213D]">{n}</p>
                <p className="mt-0.5 text-[11px] font-bold tracking-widest text-slate-400 uppercase">{l}</p>
              </div>
            ))}
          </div>
          <div className="space-y-4 px-6 py-6">
            {[["Process control block", "the data structure the operating system keeps for every process…"],
              ["Convoy effect", "the problem that occurs when a long process runs first…"],
              ["Aging", "the technique that gradually increases the priority of waiting processes…"]].map(([t, d]) => (
              <div key={t} className="flex gap-3">
                <CircleCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />
                <p className="text-sm leading-relaxed"><b className="text-[#14213D]">{t}</b> — <span className="text-slate-500">{d}</span></p>
              </div>
            ))}
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
              Sample lectures in the demo are labelled <b>SAMPLE</b>, because passing demo data off as AI output would be a strange thing to do in a study app.
            </p>
          </div>
        </div>
      </section>

      {/* who */}
      <section id="who" className="scroll-mt-20 border-t border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <p className="text-xs font-black tracking-[.18em] text-[#2563EB] uppercase">Who it&apos;s for</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#14213D] sm:text-4xl">Different semesters, same Sunday night.</h2>
          <div className="mt-11 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["University students", "Four modules, four lecturers, four slide styles. Learnify gives every lecture the same shape so revision stops depending on who taught it.", "#2563EB"],
              ["Exam candidates", "Timed quizzes with a navigator and a review screen, because reading notes again isn't the same as being tested on them.", "#7C3AED"],
              ["Fresh graduates", "Interview prep from the courses you already passed — flashcards over your own material beat random question banks.", "#059669"],
              ["Self-learners", "Working through a PDF course alone? Short-answer questions give you something to answer to, even without a lecturer.", "#EA580C"],
            ].map(([t, b, c]) => (
              <article key={t} className="group rounded-3xl border border-slate-200 bg-[#F8FAFC] p-7 transition hover:-translate-y-1 hover:bg-white hover:shadow-[0_24px_45px_-28px_rgba(20,33,61,.4)]">
                <span className="block h-1.5 w-10 rounded-full" style={{ background: c }} />
                <h3 className="mt-5 text-[17px] font-semibold text-[#14213D]">{t}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{b}</p>
              </article>
            ))}
          </div>

          <div className="relative mt-16 overflow-hidden rounded-[28px] bg-[#14213D] px-7 py-12 sm:px-12">
            <div className="dotgrid absolute inset-0 opacity-50" />
            <div className="absolute -top-20 -right-10 h-64 w-64 rounded-full bg-[#7C3AED]/30 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-8">
              <div className="max-w-xl">
                <h2 className="text-3xl font-bold tracking-tight text-white">Your next lecture could already be a quiz.</h2>
                <p className="mt-3 text-[15px] leading-relaxed text-white/70">Upload a real PDF, or open the demo and run the whole workflow on a labelled sample lecture first.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button onClick={go} className="btn-primary !px-6 !py-3.5">Get started free <ArrowRight size={17} /></button>
                <button onClick={onDemo} disabled={demoBusy} className="rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">
                  {demoBusy ? "Opening…" : "Live demo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#0E1730] py-12">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-5 lg:px-8">
          <div>
            <Logo dark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/50">Transform your lecture PDFs into summaries, MCQs, flashcards and interactive quizzes.</p>
          </div>
          <div className="flex gap-14 text-sm">
            {[["Product", [["#how", "How it works"], ["#tools", "Study tools"], ["#grounded", "Grounded AI"]]],
              ["Account", [["#who", "Who it's for"]]]].map(([h, links]) => (
              <div key={h as string}>
                <p className="font-bold text-white">{h as string}</p>
                <ul className="mt-3.5 space-y-2.5 text-white/55">
                  {(links as string[][]).map(([href, l]) => <li key={l}><a className="transition hover:text-white" href={href}>{l}</a></li>)}
                  {h === "Account" && <>
                    <li><button className="transition hover:text-white" onClick={() => onAuth("login")}>Sign in</button></li>
                    <li><button className="transition hover:text-white" onClick={() => onAuth("register")}>Create account</button></li>
                  </>}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-wrap justify-between gap-3 border-t border-white/10 px-5 pt-6 text-xs text-white/40 lg:px-8">
          <p>© {new Date().getFullYear()} Learnify AI. Built for students, not for slide decks.</p>
          <p>Upload. Understand. Learn smarter.</p>
        </div>
      </footer>
    </div>
  );
}

/* ================================= AUTH ================================== */

export function Auth({ initial, onBack, onAuthed, onDemo, demoBusy }: {
  initial: AuthMode; onBack: () => void; onAuthed: (u: User) => void; onDemo: () => void; demoBusy: boolean;
}) {
  const [mode, setMode] = useState<AuthMode | "reset">(initial);
  const [f, setF] = useState({ fullName: "", email: "", password: "", confirmPassword: "", university: "", fieldOfStudy: "", code: "" });
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const strength = Math.min(4, (f.password.length >= 8 ? 1 : 0) + (/\d/.test(f.password) ? 1 : 0) + (/[A-Z]/.test(f.password) && /[a-z]/.test(f.password) ? 1 : 0) + (f.password.length >= 12 || /[^A-Za-z0-9]/.test(f.password) ? 1 : 0));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (mode === "forgot") {
        const r = await post<{ demoCode: string }>("/api/auth", { action: "forgot", email: f.email });
        setMode("reset");
        setNotice(`No mail provider is configured in this environment, so here's your code: ${r.demoCode}. It expires in 15 minutes.`);
        return;
      }
      const body = mode === "reset"
        ? { action: "reset", email: f.email, code: f.code, password: f.password }
        : mode === "login" ? { action: "login", email: f.email, password: f.password, remember }
        : { action: "register", ...f };
      const r = await post<{ user: User }>("/api/auth", body);
      onAuthed(r.user);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  const titles = {
    login: ["Welcome back", "Your library and last quiz score are where you left them."],
    register: ["Create your account", "Free to start, and your first lecture takes about a minute."],
    forgot: ["Forgot your password?", "Enter your email and we'll generate a reset code."],
    reset: ["Set a new password", "Enter the code and choose something you'll remember."],
  }[mode];

  return (
    <div className="grid min-h-screen lg:grid-cols-[.92fr_1.08fr]">
      <aside className="relative hidden overflow-hidden bg-[#14213D] p-12 lg:flex lg:flex-col">
        <div className="dotgrid absolute inset-0 opacity-40" />
        <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#7C3AED]/30 blur-3xl" />
        <button onClick={onBack} className="relative w-fit text-left"><Logo dark /></button>
        <div className="relative my-auto max-w-md">
          <h2 className="text-4xl leading-tight font-bold tracking-tight text-white">The slides were never the study material. <span className="text-violet-300">This is.</span></h2>
          <ul className="mt-9 space-y-4">
            {[["Summaries in three depths", NotebookPen], ["Timed quizzes with explanations", Timer], ["Flashcards and a revision pile", Layers], ["Everything exportable as PDF", Download]].map(([t, I]) => {
              const Icon = I as typeof Check;
              return <li key={t as string} className="flex items-center gap-3.5 text-[15px] font-medium text-white/85"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-violet-200"><Icon size={17} /></span>{t as string}</li>;
            })}
          </ul>
          <div className="mt-11 rounded-2xl bg-white/[.07] p-5 ring-1 ring-white/10">
            <p className="text-sm leading-relaxed text-white/80">“I uploaded the operating systems deck at 11pm and sat a ten-question quiz from it before my tea went cold. The explanations quote the lecture, which is the part I trust.”</p>
            <p className="mt-3.5 flex items-center gap-2.5 text-xs font-bold text-white/60"><Avatar name="Amina Rahman" size={26} /> Amina · Computer Science, Year 3</p>
          </div>
        </div>
        <p className="relative text-xs text-white/40">Upload. Understand. Learn smarter.</p>
      </aside>

      <main className="flex items-center justify-center bg-[#F8FAFC] px-5 py-10">
        <div className="rise w-full max-w-[450px]">
          <button onClick={onBack} className="mb-8 lg:hidden"><Logo /></button>
          <h1 className="text-3xl font-bold tracking-tight text-[#14213D]">{titles[0]}</h1>
          <p className="mt-2 text-[15px] text-slate-500">{titles[1]}</p>

          {(mode === "login" || mode === "register") && (
            <div className="mt-7 grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1">
              {(["login", "register"] as const).map((m) => (
                <button key={m} onClick={() => { setMode(m); setError(""); }}
                  className={`rounded-xl py-2.5 text-sm font-bold transition ${mode === m ? "bg-white text-[#14213D] shadow-sm" : "text-slate-500 hover:text-[#14213D]"}`}>
                  {m === "login" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="mt-7 space-y-4">
            {error && <p className="pop rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</p>}
            {notice && <p className="pop rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed font-medium text-amber-900">{notice}</p>}

            {mode === "register" && (
              <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Full name</span>
                <input className="field" required value={f.fullName} onChange={set("fullName")} placeholder="Amina Rahman" autoComplete="name" /></label>
            )}
            <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Email</span>
              <span className="relative block"><Mail size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                <input className="field !pl-10" type="email" required value={f.email} onChange={set("email")} placeholder="you@university.edu" autoComplete="email" /></span></label>

            {mode === "reset" && (
              <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Reset code</span>
                <input className="field tracking-[.3em]" required inputMode="numeric" maxLength={6} value={f.code} onChange={set("code")} placeholder="000000" /></label>
            )}

            {mode !== "forgot" && (
              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#14213D]">
                  {mode === "reset" ? "New password" : "Password"}
                  {mode === "login" && <button type="button" onClick={() => { setMode("forgot"); setError(""); }} className="text-[13px] font-semibold text-[#2563EB] hover:underline">Forgot password?</button>}
                </span>
                <span className="relative block">
                  <Lock size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
                  <input className="field !pr-11 !pl-10" type={show ? "text" : "password"} required value={f.password} onChange={set("password")}
                    placeholder="At least 8 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} />
                  <button type="button" onClick={() => setShow(!show)} aria-label="Show password" className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-[#14213D]">
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
                {mode !== "login" && f.password && (
                  <span className="mt-2 flex items-center gap-2">
                    <span className="flex flex-1 gap-1.5">{[1, 2, 3, 4].map((i) => <i key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength ? (strength < 3 ? "bg-amber-400" : "bg-emerald-500") : "bg-slate-200"}`} />)}</span>
                    <span className="text-xs font-semibold text-slate-500">{["", "Weak", "Getting there", "Good", "Strong"][strength]}</span>
                  </span>
                )}
              </label>
            )}

            {mode === "register" && (
              <>
                <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Confirm password</span>
                  <input className="field" type={show ? "text" : "password"} required value={f.confirmPassword} onChange={set("confirmPassword")} placeholder="Same again, please" autoComplete="new-password" /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">University <span className="font-medium text-slate-400">(optional)</span></span>
                    <input className="field" value={f.university} onChange={set("university")} placeholder="Northbridge" /></label>
                  <label className="block"><span className="mb-1.5 block text-sm font-semibold text-[#14213D]">Field of study</span>
                    <input className="field" value={f.fieldOfStudy} onChange={set("fieldOfStudy")} placeholder="Computer Science" /></label>
                </div>
              </>
            )}

            {mode === "login" && (
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-600">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded accent-[#2563EB]" />
                Remember me for 30 days
              </label>
            )}

            <button disabled={busy} className="btn-primary w-full !py-3.5 !text-[15px]">
              {busy ? <Spinner label="Working…" /> : <>{mode === "login" ? "Sign in" : mode === "register" ? "Create my account" : mode === "forgot" ? "Send reset code" : "Save new password"} <ChevronRight size={17} /></>}
            </button>
          </form>

          {(mode === "forgot" || mode === "reset") && (
            <button onClick={() => { setMode("login"); setError(""); setNotice(""); }} className="mt-5 text-sm font-semibold text-[#2563EB] hover:underline">← Back to sign in</button>
          )}

          <div className="my-7 flex items-center gap-4"><span className="h-px flex-1 bg-slate-200" /><span className="text-xs font-bold tracking-widest text-slate-400 uppercase">or</span><span className="h-px flex-1 bg-slate-200" /></div>
          <button onClick={onDemo} disabled={demoBusy} className="btn-ghost w-full !py-3.5">
            {demoBusy ? <Spinner label="Setting up the demo…" /> : <><Play size={16} className="text-[#7C3AED]" /> Explore demo account — no sign-up</>}
          </button>
          <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
            Passwords are hashed with scrypt and sessions are stored as hashes too. Your documents are only ever returned to your account.
          </p>
        </div>
      </main>
    </div>
  );
}
