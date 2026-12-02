-- Run once in the Supabase SQL Editor or with the Supabase migration CLI.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  title text not null default 'Untitled document'
    check (char_length(title) between 1 and 200),
  content jsonb not null default '{"type":"doc","content":[]}'::jsonb
    check (jsonb_typeof(content) = 'object' and content->>'type' = 'doc'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('viewer', 'editor')),
  created_at timestamptz not null default now(),
  unique (document_id, user_id)
);

create index documents_owner_idx on public.documents(owner_id);
create index document_shares_user_idx on public.document_shares(user_id, document_id);

create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.is_doc_owner(doc_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.documents d
    where d.id = doc_id and d.owner_id = (select auth.uid())
  );
$$;

create function public.doc_role(doc_id uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select s.role from public.document_shares s
  where s.document_id = doc_id and s.user_id = (select auth.uid());
$$;

-- Expose display names, not the entire email directory, to document participants.
create function public.can_read_profile(profile_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select profile_id = (select auth.uid()) or exists (
    select 1 from public.documents d
    where d.owner_id = profile_id
      and exists (select 1 from public.document_shares s
                  where s.document_id = d.id and s.user_id = (select auth.uid()))
  ) or exists (
    select 1 from public.document_shares s
    join public.documents d on d.id = s.document_id
    where s.user_id = profile_id and d.owner_id = (select auth.uid())
  );
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.is_doc_owner(uuid) from public;
revoke all on function public.doc_role(uuid) from public;
revoke all on function public.can_read_profile(uuid) from public;
grant execute on function public.is_doc_owner(uuid) to authenticated;
grant execute on function public.doc_role(uuid) to authenticated;
grant execute on function public.can_read_profile(uuid) to authenticated;

create function public.guard_document_update()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id
     or new.id is distinct from old.id
     or new.created_at is distinct from old.created_at then
    raise exception 'Document identity cannot be changed';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger documents_before_update before update on public.documents
for each row execute function public.guard_document_update();

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;

-- Only display information is selectable; email lookup uses the server admin client.
revoke all on public.profiles from anon, authenticated;
grant select (id, display_name) on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated
using (public.can_read_profile(id));

revoke all on public.documents from anon, authenticated;
grant select, insert, update, delete on public.documents to authenticated;
create policy documents_read on public.documents for select to authenticated
using (owner_id = (select auth.uid()) or public.doc_role(id) is not null);
create policy documents_create on public.documents for insert to authenticated
with check (owner_id = (select auth.uid()));
create policy documents_update on public.documents for update to authenticated
using (public.is_doc_owner(id) or public.doc_role(id) = 'editor')
with check (public.is_doc_owner(id) or public.doc_role(id) = 'editor');
create policy documents_delete on public.documents for delete to authenticated
using (public.is_doc_owner(id));

revoke all on public.document_shares from anon, authenticated;
grant select, insert, delete on public.document_shares to authenticated;
create policy shares_read on public.document_shares for select to authenticated
using (user_id = (select auth.uid()) or public.is_doc_owner(document_id));
create policy shares_create on public.document_shares for insert to authenticated
with check (public.is_doc_owner(document_id));
create policy shares_delete on public.document_shares for delete to authenticated
using (public.is_doc_owner(document_id));

-- Newer Supabase projects may not grant default table privileges.
grant all on public.profiles, public.documents, public.document_shares to service_role;

commit;
