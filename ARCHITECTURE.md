# Ajaia Docs — architecture

## One application, two authorization layers

Next.js 15 App Router serves the UI and route handlers. Supabase Auth supplies
email/password sessions in cookies through `@supabase/ssr`; middleware refreshes
sessions and redirects unauthenticated page requests. API routes independently
validate the session with `getUser()`. The browser never receives the service key.

Postgres is the source of truth. `profiles` mirrors Auth users via an insert
trigger; `documents` stores ownership, title, JSON content, and timestamps;
`document_shares` uniquely joins a document/user with an editor/viewer role.
Indexes support ownership and recipient queries; deleting a document cascades
its shares. Seed accounts make all three roles demonstrable.

RLS grants owners full document access, editors read/update, viewers read only,
and everyone else zero rows. Shares are inserted/deleted only by owners.
Fixed-search-path SECURITY DEFINER helpers query ownership/shares without
recursive policies. An update trigger prevents changing document identity or
ownership and stamps `updated_at`; column-limited profile grants protect emails.
API checks mirror this policy using unit-tested `lib/permissions.ts`, providing
friendly errors while RLS still protects direct SDK access.

The owner-authorized sharing route uses the admin client only to resolve an
exact email or list existing collaborators' contact details. Writes use the
request's ordinary RLS-bound client. Lookup failures are generic; there is no
public account-search endpoint. Successful invitations inherently reveal that
access was granted; this is not a claim of absolute enumeration resistance.

## Editing and persistence

Tiptap JSON, not stored HTML, keeps document structure aligned with supported
extensions and avoids directly rendering imported HTML. Browser editing and
server import conversion share the same extension factory. The API validates
supported node/mark types, structure, depth, and size before persistence.

Title/content changes debounce for ~800 ms. A single in-flight request and
revision counters prevent older acknowledgements from marking newer changes
saved. Errors retain the in-memory draft and expose retry. Dashboard navigation
waits for save; closing/refreshing warns on unsaved changes. There is no offline
draft store or realtime subscription. Concurrent sessions are last-write-wins.

## Import boundary

Client and server validate name, size (2 MB), extension, and MIME using shared
Zod rules. Text is decoded strictly as UTF-8 and escaped into paragraphs; Marked
converts Markdown; Mammoth converts DOCX. ZIP metadata checks bound declared
expanded DOCX size (20 MB) and entry count. All resulting HTML passes through a
tag/attribute allowlist in DOMPurify, then `generateJSON` with the editor's
extensions. Unsupported images/layouts are discarded; empty/corrupt/oversize
results are rejected. Files are not stored, and the result becomes an owned doc.
The DOM wrapper is pinned for CommonJS-compatible serverless initialization;
CI loads the traced route and sanitizer without the full dependency tree.

## Boundaries and tradeoffs

Free-tier Supabase/Vercel keep review cost zero. Health checks touch Postgres but
are not a guarantee against pausing. CI needs no real keys; integration
verification is opt-in against seeded credentials. Automated tests cover pure
permissions, validation, sanitizer, and real DOCX/Markdown/text conversion.
Real-time collaboration, comments, history, export, rate limiting, and role
mutation were cut; roles change by remove/reinvite. Before production: add
conflict handling, durable local drafts, abuse controls, monitoring, and fuller
browser tests. Actual verification evidence is tracked separately.
