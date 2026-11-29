-- Milestone 5 & 6 Content Governance Table + Strict Admin RLS (app_metadata only)

create table if not exists public.content_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  publisher text not null,
  url text not null,
  reviewed_at date not null default current_date,
  reviewer text not null,
  claim_scope text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.content_sources enable row level security;

create policy "content_sources_read_active" on public.content_sources
  for select to authenticated
  using (is_active = true);

-- Admin writes verified strictly via server-managed app_metadata (never user_metadata)
create policy "content_sources_admin_insert" on public.content_sources
  for insert to authenticated
  with check (coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

create policy "content_sources_admin_update" on public.content_sources
  for update to authenticated
  using (coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  with check (coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

create policy "content_sources_admin_delete" on public.content_sources
  for delete to authenticated
  using (coalesce((select auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

grant select on public.content_sources to authenticated;
