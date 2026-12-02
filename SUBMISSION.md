# Ajaia Docs — submission

## Access

- Source: <https://github.com/ShahidNalwar/Ajaia-Docs>
- Source repository is currently private: invite reviewers or make it public
  before handoff. The deployed application itself is publicly accessible.
- Live URL: <https://ajaia-docs-black-two.vercel.app/>
- Video: see `WALKTHROUGH_VIDEO.txt` (author recording pending).
- Demo accounts: `alice@ajaia.demo`, `bob@ajaia.demo`, `carol@ajaia.demo`.
- Default demo password for all three: **`AjaiaDemo2026!`**.
  These work only after `npm run seed` completes; both demo password env values
  must match. All three accounts have been seeded and tested locally.
- Reviewers need no paid account or subscription.

## 60-second reviewer script

1. Sign in using **Alice**. Click **New document** and rename it.
2. Write a heading, bold text, and a list. Wait for **Saved**.
3. Open **Share**, enter `bob@ajaia.demo`, choose **Viewer**, and grant access.
4. Return to the dashboard, sign out, and sign in using **Bob**.
5. Select **Shared with me** and open the document. Notice **Viewer** and
   **View only**; content and title cannot be edited.
6. For editor behavior, open Alice's seeded **The next chapter** as Bob.
   Carol has viewer access to that same seeded document.

Additional check: as Alice, import a `.txt`, `.md`, or `.docx` file under 2 MB.
It opens as a new owned editable document; the original file is not stored.

## Included behavior

Implemented: auth/demo UI; owned/shared dashboard/search; document CRUD;
required rich text; rename; debounced autosave/retry; owner-only email sharing
and removal; read-only mode; sanitized imports; RLS and API authorization;
permission/import/content tests; responsive states; setup and architecture docs;
quality/health workflows and a repeatable RLS/API verification script.

**Implementation is not the same as end-to-end verification.** Local results
and remaining checks are in `VERIFICATION.md`. Local and live Supabase/RLS/API,
all-format import, and cross-account browser flows pass. The initial serverless
import failure was repaired and retested on Vercel. Hosted CI is green for the
verified code commit. The author still needs to attach the walkthrough video
and perform a final literal incognito-window check. The scheduled health check
has its production URL configured and a successful manual run.

## Intentionally incomplete

- No real-time sync or merge: concurrent edits are last-write-wins.
- No comments, history, public share links, export, or offline draft storage.
- Images/tables/complex Word layouts are not preserved on import.
- Changing a share role requires removal and re-invitation.
- No password recovery, production rate limiting, email invitations, or audit UI.
- Automated Playwright coverage was cut to preserve the reduced timebox.
- Real-address signup acceptance was not manually verified; Supabase rejected
  reserved synthetic test domains. Use the verified seeded accounts to review.

## With another 2–4 hours

First close any remaining verification/deployment gaps. Then prioritize
conflict warnings and one Playwright sharing regression. Explore one focused
Yjs real-time collaboration spike; comments, version history, PDF export, and
share links are subsequent increments, not a promise to finish all in four hours.

## Exact included file list

Generated dependencies/build artifacts, local OpenCode configuration, and
`.env.local` are excluded. No secrets belong in the repository.

```text
.env.example
.gitignore
.github/workflows/ci.yml
.github/workflows/keep-alive.yml
AI_LOG.md
AI_WORKFLOW.md
ARCHITECTURE.md
README.md
SCOPE.md
SUBMISSION.md
VERIFICATION.md
WALKTHROUGH_VIDEO.txt
app/(auth)/login/page.tsx
app/api/documents/route.ts
app/api/documents/[id]/route.ts
app/api/documents/[id]/share/route.ts
app/api/health/route.ts
app/api/import/route.ts
app/docs/[id]/loading.tsx
app/docs/[id]/page.tsx
app/error.tsx
app/globals.css
app/icon.svg
app/layout.tsx
app/loading.tsx
app/not-found.tsx
app/page.tsx
app/robots.ts
components.json
components/brand.tsx
components/dashboard/dashboard.tsx
components/dashboard/import-dialog.tsx
components/editor/document-editor.tsx
components/editor/toolbar.tsx
components/header.tsx
components/login-form.tsx
components/share-dialog.tsx
components/ui/button.tsx
components/ui/dialog.tsx
eslint.config.mjs
lib/api.ts
lib/client-api.ts
lib/content.ts
lib/editor-extensions.ts
lib/import/parse.ts
lib/import/validation.ts
lib/permissions.ts
lib/schemas.ts
lib/supabase/admin.ts
lib/supabase/client.ts
lib/supabase/database.types.ts
lib/supabase/env.ts
lib/supabase/server.ts
lib/types.ts
lib/utils.ts
middleware.ts
next-env.d.ts
next.config.ts
package-lock.json
package.json
postcss.config.mjs
scripts/seed.ts
scripts/verify-bundle.ts
scripts/verify-access.ts
styles.d.ts
supabase/migrations/001_init.sql
supabase/migrations/002_service_role_grants.sql
tests/api.test.ts
tests/fixtures/reviewer-notes.md
tests/helpers/docx.ts
tests/import.test.ts
tests/permissions.test.ts
tests/schemas.test.ts
tsconfig.json
vitest.config.mts
```
