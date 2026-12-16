-- Tommy's map: database setup.
-- Paste all of this into Supabase > SQL Editor > New query, then press Run. Safe to run again.

-- 1. Your map: one row per thing (people, plans, hobbies…). Only you can read or change your rows.
create table if not exists public.items (
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);
alter table public.items enable row level security;
drop policy if exists "own items" on public.items;
create policy "own items" on public.items for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- 2. Photos: a private bucket, one folder per user.
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
drop policy if exists "own photos read" on storage.objects;
drop policy if exists "own photos add" on storage.objects;
drop policy if exists "own photos change" on storage.objects;
drop policy if exists "own photos remove" on storage.objects;
create policy "own photos read" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos add" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos change" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos remove" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 3. Hangouts. Friends never touch these tables directly: they can only use the three
--    invite_ functions below, and only with a hangout's secret link token.
create table if not exists public.hangouts (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  title text not null check (char_length(title) <= 120),
  note text check (char_length(note) <= 1000),
  host_name text check (char_length(host_name) <= 40),
  people jsonb not null default '[]',          -- ids of people on your map (never shown to friends)
  status text not null default 'open' check (status in ('open', 'final')),
  final jsonb,                                  -- {"when": option id, "where": option id}
  created_at timestamptz not null default now()
);
create table if not exists public.hangout_options (
  id uuid primary key default gen_random_uuid(),
  hangout_id uuid not null references public.hangouts on delete cascade,
  kind text not null check (kind in ('when', 'where')),
  day date,
  start_time time,
  label text check (char_length(label) <= 120),
  added_by text check (char_length(added_by) <= 40),   -- empty = you added it
  created_at timestamptz not null default now()
);
create table if not exists public.hangout_replies (
  id uuid primary key default gen_random_uuid(),
  hangout_id uuid not null references public.hangouts on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  votes jsonb not null default '{}',            -- {"option id": "yes" | "maybe" | "no"}
  comment text check (char_length(comment) <= 500),
  edit_key text not null default replace(gen_random_uuid()::text, '-', ''),
  seen boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists hangout_options_h on public.hangout_options (hangout_id);
create index if not exists hangout_replies_h on public.hangout_replies (hangout_id);

alter table public.hangouts enable row level security;
alter table public.hangout_options enable row level security;
alter table public.hangout_replies enable row level security;
drop policy if exists "own hangouts" on public.hangouts;
drop policy if exists "own hangout options" on public.hangout_options;
drop policy if exists "own hangout replies" on public.hangout_replies;
create policy "own hangouts" on public.hangouts for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own hangout options" on public.hangout_options for all to authenticated
  using (exists (select 1 from public.hangouts h where h.id = hangout_id and h.owner = auth.uid()))
  with check (exists (select 1 from public.hangouts h where h.id = hangout_id and h.owner = auth.uid()));
create policy "own hangout replies" on public.hangout_replies for all to authenticated
  using (exists (select 1 from public.hangouts h where h.id = hangout_id and h.owner = auth.uid()))
  with check (exists (select 1 from public.hangouts h where h.id = hangout_id and h.owner = auth.uid()));

-- Let the website (signed in as you) use these tables. New Supabase projects don't do this automatically.
-- The rules above still decide which rows you can see: only your own.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.items, public.hangouts, public.hangout_options, public.hangout_replies to authenticated;

-- What a friend sees: the plan, its options, and other invitees' first names, ticks and comments.
create or replace function public.invite_get(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'title', h.title, 'note', h.note, 'host', coalesce(h.host_name, 'Tommy'),
    'status', h.status, 'final', h.final,
    'options', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'kind', o.kind, 'day', o.day,
        'start_time', to_char(o.start_time, 'HH24:MI'), 'label', o.label, 'added_by', o.added_by)
        order by o.day nulls last, o.start_time nulls first, o.created_at)
      from hangout_options o where o.hangout_id = h.id), '[]'),
    'replies', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'votes', r.votes, 'comment', r.comment) order by r.created_at)
      from hangout_replies r where r.hangout_id = h.id), '[]'))
  from hangouts h where h.token = p_token;
$$;

-- A friend answers (or edits their answer with the key their browser kept).
create or replace function public.invite_reply(p_token text, p_name text, p_votes jsonb, p_comment text,
  p_reply_id uuid default null, p_edit_key text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare h hangouts; v jsonb := '{}'; k text; r hangout_replies;
begin
  select * into h from hangouts where token = p_token;
  if h.id is null then raise exception 'not found'; end if;
  if h.status <> 'open' then raise exception 'closed'; end if;
  p_name := left(btrim(coalesce(p_name, '')), 40);
  if p_name = '' then raise exception 'name needed'; end if;
  for k in select jsonb_object_keys(coalesce(p_votes, '{}')) loop
    if p_votes->>k in ('yes', 'maybe', 'no')
       and exists (select 1 from hangout_options o where o.hangout_id = h.id and o.id::text = k)
    then v := v || jsonb_build_object(k, p_votes->>k); end if;
  end loop;
  if p_reply_id is not null then
    update hangout_replies set name = p_name, votes = v, comment = nullif(left(btrim(coalesce(p_comment, '')), 500), ''),
      updated_at = now(), seen = false
      where id = p_reply_id and hangout_id = h.id and edit_key = p_edit_key returning * into r;
  end if;
  if r.id is null then
    if (select count(*) from hangout_replies where hangout_id = h.id) >= 40 then raise exception 'full'; end if;
    insert into hangout_replies (hangout_id, name, votes, comment)
      values (h.id, p_name, v, nullif(left(btrim(coalesce(p_comment, '')), 500), '')) returning * into r;
  end if;
  return jsonb_build_object('id', r.id, 'edit_key', r.edit_key);
end $$;

-- A friend suggests another time or place.
create or replace function public.invite_suggest(p_token text, p_kind text, p_day date, p_time time, p_label text, p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare h hangouts; oid uuid;
begin
  select * into h from hangouts where token = p_token;
  if h.id is null then raise exception 'not found'; end if;
  if h.status <> 'open' then raise exception 'closed'; end if;
  if p_kind not in ('when', 'where') then raise exception 'bad kind'; end if;
  if p_kind = 'when' and p_day is null then raise exception 'day needed'; end if;
  if p_kind = 'where' and btrim(coalesce(p_label, '')) = '' then raise exception 'place needed'; end if;
  if (select count(*) from hangout_options where hangout_id = h.id) >= 25 then raise exception 'full'; end if;
  insert into hangout_options (hangout_id, kind, day, start_time, label, added_by)
    values (h.id, p_kind, case when p_kind = 'when' then p_day end, case when p_kind = 'when' then p_time end,
      nullif(left(btrim(coalesce(p_label, '')), 120), ''), left(btrim(coalesce(p_name, 'A friend')), 40))
    returning id into oid;
  return oid;
end $$;

revoke all on function public.invite_get(text) from public;
revoke all on function public.invite_reply(text, text, jsonb, text, uuid, text) from public;
revoke all on function public.invite_suggest(text, text, date, time, text, text) from public;
grant execute on function public.invite_get(text) to anon, authenticated;
grant execute on function public.invite_reply(text, text, jsonb, text, uuid, text) to anon, authenticated;
grant execute on function public.invite_suggest(text, text, date, time, text, text) to anon, authenticated;

-- 4. Live updates in the app when you change something on another device or a friend replies.
do $$ begin
  begin alter publication supabase_realtime add table public.items; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.hangout_replies; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.hangout_options; exception when duplicate_object then null; end;
end $$;
