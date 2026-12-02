# AI-assisted engineering log

- Initial scope: accepted the locked stack and cut real-time collaboration and other stretch work to protect the four-hour core. Verification: checked the phase allocations total 240 minutes.
- Database design: use fixed-search-path SECURITY DEFINER helpers to avoid recursive RLS; protect document ownership separately because update policies alone do not prevent changing owner_id. Verification: migration review; live database checks pending.
- Product naming: user selected Ajaia Docs; use `ajaia-docs` for repository/package/Vercel naming. Verification: no Git remote exists yet; deployment hostname availability remains unverified.
