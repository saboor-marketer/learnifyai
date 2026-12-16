# Learnify AI — Your Smart Learning Assistant

**Upload. Understand. Learn smarter.** Upload a lecture PDF and Learnify turns it into summaries,
exam notes, MCQs, flashcards, short-answer questions and timed interactive quizzes, then keeps the
whole lot in a personal library with your quiz history.

## A note on the stack

The original brief asked for Flask + PyMuPDF + Firebase + Bootstrap. This project was built in an
environment that runs **Next.js (App Router) with PostgreSQL**, and a Flask server can't be hosted
here — so rather than hand over code that wouldn't run, every feature was implemented properly on
the available runtime. The mapping is close:

| Brief | Here |
|---|---|
| Flask routes | Next.js route handlers in `src/app/api/*` |
| PyMuPDF extraction | `unpdf` on the server, with magic-byte, size and image-only checks |
| Firebase Firestore | PostgreSQL via Drizzle (`src/db/schema.ts`) — users, sessions, documents, materials, quiz attempts, card progress, activities, notes |
| Firebase Authentication | scrypt password hashing, httpOnly session cookies, tokens stored hashed |
| Google Gemini API | Same, server-side in `src/lib/study-engine.ts` |

If you'd rather have the Flask version as source code for a different host, ask and it can be
written against this same data model and prompt design.

## Connecting Google Gemini

Gemini is wired up and switches on automatically when a key exists:

```bash
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash   # optional, this is the default
```

The key is read only on the server and sent as an `x-goog-api-key` header. Prompts instruct the
model to use the lecture text alone and preserve its terminology, MCQs use the
`{ questions: [{ question, options[4], correct_answer, explanation }] }` shape, large documents
are sampled in chunks across their length, and every response is validated (four distinct options,
a `correct_answer` that matches one of them, enough valid items) before a student sees it.

**Without a key**, a built-in extractive engine builds the same materials from the lecture's actual
sentences: it ranks sentences by concept density, pulls out explicit definitions, and writes
definition and cloze questions whose explanations quote the source line. The interface labels which
engine produced each material, and sample lectures are labelled SAMPLE, because passing demo data
off as AI output would be a strange thing to do in a study app.

## What works

- **Accounts** — registration, login with remember-me, logout, password reset code, profile and password change. Documents are scoped to their owner in every query.
- **Upload** — drag and drop, real upload progress, PDF preview, format/size validation, an honest OCR-limitation message for image-only files, extracted-text preview. Pasting text and labelled samples are there as fallbacks.
- **Workspace** — overview, summaries at three depths, important concepts plus your own notes, MCQs (5/10/15/20), a timed quiz with navigator and flags, flipping flashcards with a revision pile, and short-answer questions with individual answer reveal.
- **History and export** — library with search, date and subject filters, best scores; quiz attempts with full reviews; downloadable PDFs for summaries, MCQs (with answers or as a blank practice test), flashcards and short questions.
- **Demo** — one click, no sign-up, with three sample lectures already processed.

## Running it

```bash
npm install
npx drizzle-kit migrate   # uses DATABASE_URL_UNPOOLED, or DATABASE_URL
npm run build && npm run start
```

For Vercel, follow [DEPLOYMENT.md](DEPLOYMENT.md). It covers Neon, the pooled
and direct database URLs, GitHub import, environment variables, verification
and the platform's 4.5 MB function request limit.

The password-reset code is shown on screen because no mail provider is configured here; swap that
one response in `src/app/api/auth/route.ts` for an email send before real users arrive.
