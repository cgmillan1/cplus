-- v13: app_errors. The website, admin and client portal report JavaScript errors here,
-- so problems are seen in hours, not weeks. Anyone can add a row (short text only); only the admin can read.
create table if not exists public.app_errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  app text not null default 'cplus' check (length(app) <= 20),
  page text not null check (length(page) <= 60),
  msg text not null check (length(msg) <= 300),
  src text check (length(src) <= 200),
  line int,
  ua text check (length(ua) <= 160)
);
create index if not exists app_errors_at on public.app_errors (at desc);
alter table public.app_errors enable row level security;
drop policy if exists "anyone reports errors" on public.app_errors;
create policy "anyone reports errors" on public.app_errors for insert to anon, authenticated with check (length(msg) > 0 and at > now() - interval '5 minutes');
drop policy if exists "admin reads errors" on public.app_errors;
create policy "admin reads errors" on public.app_errors for select to authenticated using (public.my_role() = 'admin');
grant insert on public.app_errors to anon, authenticated;
grant select on public.app_errors to authenticated;
