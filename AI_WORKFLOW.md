# Ajaia Docs — AI workflow

## Tools and division of work

OpenCode with GPT-6.1 Sol assisted with planning, implementation, tests,
documentation, shell checks, and in-app browser inspection. No subagents were
used. The user selected the product scope/name, supplied the Supabase project
and credentials, configured the GitHub repository, and controls external
deployment/authentication and the walkthrough recording.

AI accelerated the repetitive parts: scaffolding clients/routes, shared Zod
schemas, toolbar and dialog controls, migrations, test fixtures, and handoff
documents. The working decision log is `AI_LOG.md`; this is its concise summary,
not a claim that generated code was accepted without review.

## Concrete revisions and rejected shortcuts

- Kept the locked stack and rejected real-time collaboration/export expansion
  after the user reported only 150 minutes remaining.
- Added a database trigger protecting `owner_id`, `id`, and `created_at`.
  An update RLS predicate alone would not prevent an editor changing ownership.
- Used fixed-search-path SECURITY DEFINER helpers to avoid policy recursion,
  and restricted profile email selection instead of exposing a user directory.
- Corrected the initial migration's assumption about service-role default table
  grants after seeding returned “permission denied for table profiles.”
  Added a repair migration; database verification remains a separate gate.
  After the grant was applied, seeding and direct RLS/API verification passed.
- Replaced shallow JSON validation with bounded node/mark/structure validation
  before accepting content into the editor.
- Serialized autosaves and tracked revisions rather than trusting any completed
  request to mean the current draft was saved.
- Added ZIP expansion checks and a real DOCX ZIP test fixture rather than only
  testing text imports or pretending DOCX conversion was proven by installation.
- Pinned Supabase versions compatible with the local Node version; applied a
  compatible patched PostCSS override after an audit found advisories.
- Live testing caught an import startup failure that local unit/full-install
  tests missed. Kept the locked sanitizer stack but pinned its wrapper to a
  CommonJS-compatible release, moved initialization inside the API error
  boundary, and added an isolated traced-route/sanitizer check to CI.
  The deployed retest passed text/Markdown/DOCX imports and rejection cases.
- Kept role changes as explicit remove/reinvite instead of expanding database
  update privileges for an optional convenience.

## Verification and honesty

Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
Tests assert the full permission matrix, malformed JSON rejection, actual
text/Markdown/DOCX conversion, XSS stripping, and invalid-file boundaries.
The browser was used to exercise demo auth, editing/formatting, autosave/reopen,
file-picker import, sharing, both recipient roles, removal, and delete dialogs.
It caught a stale prefetched auth redirect; fresh auth/dashboard navigation
fixed it and the demo transitions were rerun successfully. Accessibility audits
also caught contrast issues that were corrected.
A simulated PATCH failure verified that retry preserved and saved the in-memory
draft after the connection was restored.
`scripts/verify-access.ts` exercises direct RLS and API denials when credentials
and migration grants are working; its direct RLS/API and all-format import
checks passed. It does not use a privileged client to prove ordinary user access.

`VERIFICATION.md` records what actually ran and what remains blocked.
Deployment, incognito review, or cross-account behavior must not be described
as verified until executed. The AI did not record the walkthrough; the user
must supply its URL in `WALKTHROUGH_VIDEO.txt`.

Final evidence: the real Vercel URL passed live auth/editing/sharing and the
RLS/API/all-format import suite; hosted CI passed on Linux/Node 22. The browser
started without a production app session or Vercel login. It was not a literal
incognito window; that final check and the video remain with the author.
