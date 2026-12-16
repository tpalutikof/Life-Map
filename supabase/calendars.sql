-- Tommy's map: show your other calendars (iCloud, Outlook, Google) on the map.
-- Run once in Supabase > SQL Editor. Safe to run again.
create table if not exists public.cal_feeds (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) <= 40),
  url text not null check (char_length(url) <= 2000),
  color text,
  home boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.cal_feeds enable row level security;
drop policy if exists "own calendar feeds" on public.cal_feeds;
create policy "own calendar feeds" on public.cal_feeds for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
grant select, insert, update, delete on public.cal_feeds to authenticated;
grant select on public.cal_feeds to service_role;
