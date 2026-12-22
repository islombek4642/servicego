-- Service Go V1 Features Migration
-- Adds verification, portfolio, geolocation, featured/boost, and order chat

-- 1. Extend providers
alter table public.providers
  add column if not exists portfolio_urls text[] not null default '{}',
  add column if not exists verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified')),
  add column if not exists verification_doc_url text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists is_featured boolean not null default false,
  add column if not exists featured_until timestamptz;

-- Sync existing verified providers
update public.providers
set verification_status = 'verified'
where is_verified = true and verification_status = 'unverified';

-- 2. Extend service_requests
alter table public.service_requests
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists issue_photo_url text,
  add column if not exists agreed_price_uzs integer;

-- 3. Order Chat Messages
create table if not exists public.order_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  body text not null default '',
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.order_messages enable row level security;

create index if not exists idx_order_messages_request on public.order_messages(request_id, created_at);

create policy "Order participants can read messages"
  on public.order_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.service_requests r
      left join public.providers p on p.id = r.provider_id
      where r.id = order_messages.request_id
        and (r.client_id = (select auth.uid()) or p.user_id = (select auth.uid()))
    )
  );

create policy "Order participants can send messages"
  on public.order_messages for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.service_requests r
      left join public.providers p on p.id = r.provider_id
      where r.id = order_messages.request_id
        and (r.client_id = (select auth.uid()) or p.user_id = (select auth.uid()))
    )
  );

-- 4. Storage Bucket for portfolio, verification docs, and chat/issue photos
insert into storage.buckets (id, name, public)
values ('service-go-media', 'service-go-media', true)
on conflict (id) do nothing;

create policy "Public read access for service-go-media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'service-go-media');

create policy "Authenticated upload to service-go-media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'service-go-media');

create policy "Authenticated update in service-go-media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'service-go-media');

