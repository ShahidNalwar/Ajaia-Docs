# Ajaia Docs — scope and timebox

Budget: four hours. Optimize for a coherent deployed slice, not feature count.

Revised execution constraint: user reported 150 minutes remaining at the start of Phase 1.
Preserve required flows; cut optional Markdown export and Playwright. Live verification
still depends on external GitHub/Vercel access.

## Product identity
- Display name: **Ajaia Docs** in the UI header, page titles, README, and documentation.
- GitHub repository, package, and Vercel project slug: `ajaia-docs`.
- Preferred production URL: `https://ajaia-docs.vercel.app`, subject to availability.
- Assigned live URL: `https://ajaia-docs-black-two.vercel.app/`.

## Must-have
- Next.js 15 App Router, strict TypeScript, Tailwind/shadcn UI, Tiptap JSON, Supabase Auth/Postgres/RLS, Vercel Hobby.
- Email/password login, signup, and Alice/Bob/Carol demo login buttons.
- Create, reopen, rename, edit, save, and owner-delete documents.
- Bold, italic, underline, paragraph/H1/H2/H3, bullet/numbered lists.
- Debounced autosave (~800 ms), visible status, recoverable save errors.
- Owned/shared dashboard, owner-only email sharing, editor/viewer roles, removal.
- API authorization plus RLS, server-only service key, generic email lookup errors.
- Import .txt/.md/.docx (maximum 2 MB), validate and sanitize server-side.
- Permission/import tests, clean typecheck/lint, CI, accessible error/empty/loading states.
- Public working deployment, demo credentials, setup/architecture/AI/submission docs.

## Should-have
- Responsive, polished visual design and keyboard-accessible controls.
- Health endpoint and scheduled keep-alive (not a guarantee against free-tier pauses).
- Optional share-flow browser test if the core is already verified.

## Deprioritized
- Real-time collaboration, comments, version history, PDF export, public share links:
  beyond the four-hour core slice.
- Password recovery and account settings: demo-focused authentication is sufficient.
- Markdown export: only if all required flows are deployed and verified.

## Phases
0. Scope and SQL — 15 minutes.
1. Foundation, auth, seed, early deployment — 30 minutes.
2. Dashboard, CRUD, editor, autosave — 60 minutes.
3. Sharing and access — 35 minutes.
4. Imports — 30 minutes.
5. Tests and polish — 25 minutes.
6. Documentation and CI — 25 minutes.
7. Live verification — 20 minutes.

Each phase ends with available checks, a Conventional Commit, and done/next/risks.
External setup or unavailable credentials must be reported, never marked verified.

## Current delivery state
- Required product implementation is complete and locally verified, including
  real Supabase RLS/API checks, all three import formats, and cross-account UI.
- Typecheck/lint/tests/build pass; documentation and CI workflows are included.
- Live auth/editing/sharing and all three import formats verified; serverless
  compatibility fix deployed and live integration retest passed. Hosted CI is
  green. Author's literal incognito confirmation and video URL remain.
