# Ajaia Docs — verification record

## Executed
- Foundation and core production builds passed locally.
- Final expanded application production build passed (all UI/API routes).
- Typecheck and lint passed after each implemented code increment.
- All 29 tests passed across four suites: permissions, imports (including a real
  DOCX ZIP), content schemas, and API body/error boundaries.
- Dependency audit reported zero vulnerabilities after the PostCSS override.
- In-app browser: `/login` rendered, accessible inputs/demo buttons were present,
  and page title was “Sign in · Ajaia Docs”. Screenshot inspected.
- Invalid credentials produced the expected friendly sign-in error.
- Final local production Lighthouse audits of login, dashboard, and editor:
  accessibility 100, best practices 100, SEO 100, no reported failures.
  These are local page audits, not a production performance benchmark.
- Both configured demo password variables match the documented default.
- Supabase Auth admin preflight succeeded; the seed failure is table privileges,
  not an invalid Auth admin key.
- Table grants repaired; `npm run seed` completed for Alice/Bob/Carol and samples.
- `npm run verify:access` passed against real Supabase with public-key clients:
  unshared user zero rows, viewer read-only, editor write/no-share/no-delete,
  ownership immutability, restricted email directory, and immediate revocation.
- API checks passed: unauthorized responses, viewer denials, successful persisted
  text/Markdown/DOCX imports, and wrong-type/corrupt/oversize errors.
- Browser: demo login/signout, create/rename, bold/italic/underline, H1/H2/H3,
  both lists, autosave and refresh persistence passed.
- Browser: Alice invited Bob as viewer; Bob saw the Viewer badge under Shared
  with me and a read-only editor/title with no Share button.
- Browser: Bob's seeded editor document was editable without sharing controls;
  Carol's seeded viewer document was read-only and her empty owned state worked.
- Browser: unshared document showed the friendly unavailable/forbidden page.
- Browser: Markdown file-picker upload preserved headings/lists/marks and
  removed the embedded script; owner collaborator removal and delete dialogs
  worked. Browser-created verification documents were removed; seeds preserved.
- Browser: simulated a failed PATCH, retained the renamed draft, restored the
  network, clicked Error — retry, and confirmed the new title persisted through
  the read API. Removed that temporary retry-test document afterward.
- `/api/health` returned 200 with `{"status":"ok"}`.
- After the final build, `npm start` and the complete RLS/API/all-format import
  integration suite passed again against the production server locally.
- Git remote configured as `https://github.com/ShahidNalwar/Ajaia-Docs.git`.

## External delivery / not yet verified
- Live URL: https://ajaia-docs-black-two.vercel.app/
- Live health returns 200; anonymous access reaches login without Vercel auth.
- Live browser: Alice login, create/rename/bold shortcut/save/refresh, owner email
  sharing to Bob, signout, Bob login, Shared with me, read-only content/title
  and shared-owner banner passed. The temporary document and shares were removed.
- Live API: RLS/permission checks passed; imports returned a framework HTML 500
  before the handler. DOM wrapper compatibility fix and lazy initialization
  are in progress; all-format live retest is required before final submission.
- Hosted CI run and literal incognito-window check remain unconfirmed.
- Video URL awaits the author's recording.
- Public signup with a real email address was not tested: Supabase rejected the
  reserved synthetic `.demo` and `example.com` addresses used for the check.
  Admin-seeded demo accounts and their real login sessions are verified.

## Manual acceptance checklist
- [x] Local `/api/health` returns 200 and `{"status":"ok"}`.
- [x] Alice/Bob/Carol demo buttons work, including signout/login transitions.
- [x] Create, rename, format, save, refresh, reopen; formatting is preserved.
- [x] Bold/italic/underline, H1/H2/H3 and both list toolbar controls work.
- [x] Import .txt/.md/.docx; reject unsupported, empty, corrupt and >2 MB files.
- [x] Alice shares to Bob as viewer; Bob sees Shared with me and cannot edit.
- [x] Bob can edit the seeded editor document, but cannot share/delete it.
- [x] Owner removes access; revoked user gets zero rows (integration).
- [x] Unshared user receives zero rows directly from Supabase.
- [ ] Production works without Vercel authentication in incognito.
- [ ] CI is green; deployment URL and video URL are recorded.
