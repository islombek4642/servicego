-- Service Go MVP Database Schema
-- Compatible with Supabase Postgres 15+

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  preferred_language text not null default 'uz' check (preferred_language in ('uz', 'ru', 'en')),
  role text not null default 'client' check (role in ('client', 'provider', 'both')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2. Service Providers
create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  category text not null check (category in ('plumbing', 'electrical', 'computer', 'cleaning', 'appliance', 'handyman')),
  district text not null,
  phone text not null,
  hourly_rate_uzs integer not null default 80000 check (hourly_rate_uzs >= 0),
  bio text not null default '',
  skills text[] not null default '{}',
  response_minutes integer not null default 15,
  completed_jobs integer not null default 0,
  rating_avg numeric(3, 2) not null default 5.00,
  reviews_count integer not null default 0,
  is_verified boolean not null default false,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.providers enable row level security;

create index if not exists idx_providers_category on public.providers(category);
create index if not exists idx_providers_district on public.providers(district);

create policy "Providers are publicly readable"
  on public.providers for select
  to anon, authenticated
  using (true);

create policy "Authenticated users can create their provider profile"
  on public.providers for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Providers can update their own profile"
  on public.providers for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 3. Service Requests (Bookings)
create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.profiles(id) on delete set null,
  provider_id uuid not null references public.providers(id) on delete cascade,
  category text not null,
  title text not null,
  description text not null default '',
  district text not null,
  address text not null,
  client_phone text not null,
  preferred_date text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.service_requests enable row level security;

create index if not exists idx_requests_client on public.service_requests(client_id);
create index if not exists idx_requests_provider on public.service_requests(provider_id);

create policy "Clients and assigned providers can read requests"
  on public.service_requests for select
  to authenticated
  using (
    (select auth.uid()) = client_id
    or exists (
      select 1 from public.providers p
      where p.id = service_requests.provider_id
        and p.user_id = (select auth.uid())
    )
  );

create policy "Authenticated clients can create requests"
  on public.service_requests for insert
  to authenticated
  with check ((select auth.uid()) = client_id);

create policy "Clients or assigned providers can update request status"
  on public.service_requests for update
  to authenticated
  using (
    (select auth.uid()) = client_id
    or exists (
      select 1 from public.providers p
      where p.id = service_requests.provider_id
        and p.user_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = client_id
    or exists (
      select 1 from public.providers p
      where p.id = service_requests.provider_id
        and p.user_id = (select auth.uid())
    )
  );

-- 4. Reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.service_requests(id) on delete set null,
  provider_id uuid not null references public.providers(id) on delete cascade,
  client_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

create index if not exists idx_reviews_provider on public.reviews(provider_id);

create policy "Reviews are publicly readable"
  on public.reviews for select
  to anon, authenticated
  using (true);

create policy "Authenticated clients can post reviews"
  on public.reviews for insert
  to authenticated
  with check ((select auth.uid()) = client_id);

-- Trigger to keep provider rating_avg and reviews_count synced
create or replace function public.sync_provider_rating()
returns trigger
language plpgsql
security invoker
as $$
begin
  update public.providers
  set
    reviews_count = (select count(*) from public.reviews where provider_id = new.provider_id),
    rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where provider_id = new.provider_id), 5.00)
  where id = new.provider_id;
  return new;
end;
$$;

drop trigger if exists trg_sync_provider_rating on public.reviews;
create trigger trg_sync_provider_rating
after insert on public.reviews
for each row execute function public.sync_provider_rating();

