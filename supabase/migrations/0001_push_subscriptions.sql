-- Devices that get "I love you" push notifications.
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  p256dh     text not null,
  auth       text not null,
  time_zone  text not null default 'UTC',
  love_count integer not null default 0,
  last_love  text,                       -- "YYYY-MM-DD HH:MM" of the last one counted
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Only the edge functions (service role) touch this table. No public policies.
alter table public.push_subscriptions enable row level security;

-- Count one "I love you" for a device and minute, at most once.
-- Returns the new count, or no row if this minute was already counted.
create or replace function public.claim_love(p_endpoint text, p_key text)
returns table (love_count integer)
language sql
security definer
set search_path = public
as $$
  update push_subscriptions s
     set love_count = s.love_count + 1,
         last_love  = p_key
   where s.endpoint = p_endpoint
     and s.last_love is distinct from p_key
  returning s.love_count;
$$;

revoke all on function public.claim_love(text, text) from public, anon, authenticated;
