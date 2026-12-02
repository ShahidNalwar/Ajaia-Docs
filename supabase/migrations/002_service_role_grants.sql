-- Safe repair for projects that ran 001 before explicit service-role grants.
grant all on public.profiles, public.documents, public.document_shares to service_role;
