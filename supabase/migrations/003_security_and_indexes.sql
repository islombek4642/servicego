-- Fix mutable search_path on trigger function
alter function public.sync_provider_rating() set search_path = pg_catalog, public;

-- Add missing covering indexes on foreign keys & catalog sort order
create index if not exists idx_order_messages_sender_id on public.order_messages(sender_id);
create index if not exists idx_providers_user_id on public.providers(user_id);
create index if not exists idx_reviews_client_id on public.reviews(client_id);
create index if not exists idx_reviews_request_id on public.reviews(request_id);
create index if not exists idx_providers_featured_rating on public.providers(is_featured desc, rating_avg desc);

