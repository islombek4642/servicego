-- Service Go Track 1: Admin Role, Moderation, and User Reports

-- 1. Extend profiles.role to allow 'admin'
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('client', 'provider', 'both', 'admin'));

-- 2. Allow admins to verify/unverify providers
create policy "Admins can update any provider verification"
  on public.providers for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles pr
      where pr.id = (select auth.uid()) and pr.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles pr
      where pr.id = (select auth.uid()) and pr.role = 'admin'
    )
  );

-- 3. Reports table for moderation
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  provider_id uuid references public.providers(id) on delete cascade,
  request_id uuid references public.service_requests(id) on delete set null,
  reason text not null check (char_length(trim(reason)) > 0),
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create index if not exists idx_reports_status on public.reports(status, created_at desc);
create index if not exists idx_reports_provider on public.reports(provider_id);

create policy "Authenticated users can submit reports"
  on public.reports for insert
  to authenticated
  with check ((select auth.uid()) = reporter_id);

create policy "Reporters and admins can view reports"
  on public.reports for select
  to authenticated
  using (
    reporter_id = (select auth.uid())
    or exists (
      select 1 from public.profiles pr
      where pr.id = (select auth.uid()) and pr.role = 'admin'
    )
  );

create policy "Admins can update report status"
  on public.reports for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles pr
      where pr.id = (select auth.uid()) and pr.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles pr
      where pr.id = (select auth.uid()) and pr.role = 'admin'
    )
  );

