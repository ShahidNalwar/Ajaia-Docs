# Ajaia Docs

A calm, lightweight collaborative document editor built for the Ajaia LLC
AI-Native Full Stack Developer assessment. Write rich text, import an existing
file, and share a document with an existing account as an editor or viewer.
No paid services are required.

Live app: <https://ajaia-docs-black-two.vercel.app/>

## Features

- Email/password signup and login; one-click Alice/Bob/Carol demo logins.
- Owned/shared document sections with search, owner names, and role badges.
- Create, rename, delete, and reopen documents; formatting stored as Tiptap JSON.
- Bold, italic, underline, paragraph/H1/H2/H3, bulleted and numbered lists,
  undo/redo, active toolbar states, and keyboard shortcuts.
- Debounced autosave (~800 ms), saving/error/retry status, and an unsaved-change
  warning when closing or refreshing a tab.
- Owner-only email sharing and access removal; editors can write, viewers cannot.
- **Import: `.txt`, `.md`, `.docx`, maximum 2 MB.** Text files must be UTF-8.
  Basic headings, lists, and formatting are preserved where supported.
  Images, tables, embedded objects, and complex Word layouts are not supported.
- Responsive UI, keyboard-accessible Radix dialogs, loading/empty/error states,
  and toast feedback.

## Stack

Next.js 15 App Router, React, strict TypeScript, Tailwind CSS, shadcn-style
Radix components, Tiptap, Supabase Auth/Postgres/RLS and `@supabase/ssr`.
Imports use Mammoth, Marked, DOMPurify, and `@tiptap/html`.
Zod validates inputs; Vitest tests permissions, content validation, and imports.
GitHub Actions runs checks. Hosting target: Vercel Hobby.

Focused supporting dependencies: Radix Slot/Dialog, CVA, clsx, and tailwind-merge
implement shadcn patterns; Lucide supplies icons; Sonner supplies toasts;
`server-only` protects privileged imports; `tsx` runs TypeScript scripts.

## Local setup

### 1. Install prerequisites

- Node.js **22 LTS** recommended (also tested locally with Node 20.19).
- npm, Git, a free Supabase project, and optionally a free Vercel account.

```sh
git clone https://github.com/ShahidNalwar/Ajaia-Docs.git
cd Ajaia-Docs
npm ci
```

### 2. Configure Supabase

1. Create a Supabase project and wait for it to become available.
2. In **Authentication → Providers → Email**, disable **Confirm email** for this
   demo. This allows immediate login after signup.
3. Open **SQL Editor**, paste `supabase/migrations/001_init.sql`, and run it.
   It creates the tables, auth trigger, helper functions, grants, and policies.
4. If you previously ran an older version of migration 001, also run
   `supabase/migrations/002_service_role_grants.sql` (safe to rerun).
5. Under **Project Settings → API Keys**, copy the project URL, publishable key
   (or legacy anon key), and **legacy service_role key**.

### 3. Configure environment variables

Copy `.env.example` to `.env.local`, then replace its placeholders:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
DEMO_PASSWORD=AjaiaDemo2026!
NEXT_PUBLIC_DEMO_PASSWORD=AjaiaDemo2026!
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is supported as a legacy alternative to the
publishable-key variable. If both exist, the publishable key takes precedence.
Both demo password variables must agree. Demo credentials are intentionally
public; the service-role key is not. Never commit `.env.local`.

### 4. Seed and run

```sh
npm run seed
npm run dev
```

Open <http://localhost:3000>. The seed is repeatable: it creates/updates demo
accounts, preserves existing sample document content, and ensures sample shares.
Run it only against the assessment project, since it resets demo passwords.

| Account | Email | Default password |
| --- | --- | --- |
| Alice | `alice@ajaia.demo` | `AjaiaDemo2026!` |
| Bob | `bob@ajaia.demo` | `AjaiaDemo2026!` |
| Carol | `carol@ajaia.demo` | `AjaiaDemo2026!` |

Alice owns “The next chapter”; Bob is its editor and Carol its viewer.
New sharing recipients must already have signed up. Use the email above, not
an actual mailbox. These are public demo accounts: do not enter private data.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run verify:bundle
```

Tests cover all permission roles, ownership-field rejection, bounded rich-text
validation, real DOCX conversion, Markdown headings/lists/marks, plain-text
escaping, sanitization, incorrect types, oversize files, empty input, and corrupt
DOCX files.
The bundle check loads the import route and sanitizer using only Next.js-traced
files in an isolated temporary directory, rather than the full node_modules.

With a running app and seeded database:

```sh
npm run verify:access
```

This uses **real signed-in public-key clients**, not the service-role client,
to verify RLS: zero rows for an unshared user; viewer write/delete denial;
editor writes but cannot steal ownership, delete, or share; restricted email
directory; and revoked access. It also verifies API denials using session cookies.
It also verifies real imports of all three formats and invalid-file errors,
creating and removing temporary documents. To test a deployment, set
`VERIFY_BASE_URL` to the production origin before running it.

See `VERIFICATION.md` for actual results and remaining checks.

## Deployment — Vercel Hobby

1. Push the source to your GitHub repository.
2. In <https://vercel.com/new>, import the repository.
3. Project name: **`ajaia-docs`**; framework: **Next.js**; root: **`./`**.
4. Add the six environment variables above using real values. Set
   `NEXT_PUBLIC_APP_URL` to the actual Vercel production origin.
5. Choose Node 22 in project settings. Deploy.
6. In **Settings → Deployment Protection**, ensure production is accessible
   without a Vercel login. Confirm in an incognito window.
7. Set Supabase **Authentication → URL Configuration → Site URL** to that origin.
8. Open `/api/health`; expect `{"status":"ok"}`.
9. Run the reviewer script in `SUBMISSION.md`.

Public `NEXT_PUBLIC_*` variables are embedded at build time. Redeploy after
changing them. The service-role key must never have a `NEXT_PUBLIC_` prefix.

For the scheduled health check, add a GitHub Actions **repository variable**
named `APP_URL` containing the actual production origin. The workflow requests
`/api/health` approximately every two days. GitHub can delay/disable scheduled
runs, and Supabase free-tier pause behavior is not guaranteed by this mechanism.

## Troubleshooting

- **Permission denied for profiles:** run migration 002 and verify the server
  variable is the service_role key. Do not weaken RLS or expose the email column.
- **Demo login fails:** run `npm run seed`; ensure both password variables match,
  email confirmation is off, and the app was rebuilt after env changes.
- **Share fails:** recipient must exist, must not be you, and must not already
  have a share. To change a role, remove access and invite again.
- **Supabase paused:** restore the project in the dashboard, then retry.
- **Import fails:** confirm extension, MIME type, UTF-8 for text, and size.
  A corrupt/encrypted/image-only Word file cannot become editable text.
- **Saving fails:** keep the tab open, check the connection, and click
  **Error — retry**. Drafts are not an offline persistence feature.

## Scope and tradeoffs

No real-time collaboration: simultaneous saves are last-write-wins. No comments,
history, public share links, Markdown/PDF export, password recovery, or production
abuse/rate-limit infrastructure. See `ARCHITECTURE.md`, `SCOPE.md`,
`AI_LOG.md`, `AI_WORKFLOW.md`, and `SUBMISSION.md`.
