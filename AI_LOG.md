# AI-assisted engineering log

- Initial scope: accepted the locked stack and cut real-time collaboration and other stretch work to protect the four-hour core. Verification: checked the phase allocations total 240 minutes.
- Database design: use fixed-search-path SECURITY DEFINER helpers to avoid recursive RLS; protect document ownership separately because update policies alone do not prevent changing owner_id. Verification: migration review; live database checks pending.
- Product naming: user selected Ajaia Docs; use `ajaia-docs` for repository/package/Vercel naming. Verification: no Git remote exists yet; deployment hostname availability remains unverified.
- Timebox revision: user reduced remaining time to 150 minutes; cut optional export and Playwright while retaining meaningful unit and direct RLS tests.
- Dependencies beyond the locked list: Radix Slot/Dialog, class-variance-authority, clsx, and tailwind-merge implement shadcn patterns; lucide-react supplies accessible toolbar icons; sonner supplies toast feedback; tsx runs the TypeScript seed; server-only protects admin imports. All are focused infrastructure, not extra product scope.
- Foundation verification: production build and five permission tests passed. Seed exposed missing service-role table privileges; added an explicit grant and repair migration. Database verification remains pending user execution.
- Dependency verification: current Supabase packages required Node 22 while the machine runs Node 20; pinned compatible SSR/client versions. Overrode PostCSS to a patched compatible release; npm audit reports zero vulnerabilities.
- Autosave review: serialize writes and track revision numbers so a slow request cannot mark a newer draft saved; dashboard navigation waits for a successful save. Last-write-wins across sessions is an explicit non-real-time tradeoff.
- Sharing scope: changing roles uses remove/reinvite rather than adding share-row update privileges. Email lookup returns only generic failures or successful grants; collaborator emails are returned only after owner authorization.
