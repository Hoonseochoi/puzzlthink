-- Realtime hardening.
--
-- 1) The live feed ("live-events") moves to a private Realtime topic. Browsers may receive it (select policy on
--    realtime.messages) but have no insert policy, so only the database (realtime.send) can publish on it.
--    The client joins with { private: true } (src/components/LiveIsland.tsx). Tabs still on the old code listen on
--    the public topic and simply stop getting alerts until they reload.
--
-- 2) Room keys: friend and open rooms sign every message with a per-browser key (src/lib/roomIdentity.ts). A
--    signed-in browser binds its key to its own account here, and the other players read the account from here
--    instead of trusting what a peer says about itself. A key bound by two accounts names nobody.

-- 1) Live feed -----------------------------------------------------------------------------------------------
create or replace function public.live_emit(p_kind text, p_game text, p_name text, p_other text default null, p_value integer default null)
returns void language plpgsql security definer set search_path = public as $$
declare rid bigint;
begin
  if p_name is null then return; end if;
  insert into public.live_events (kind, game, name, other, value) values (p_kind, p_game, left(p_name, 16), left(p_other, 16), p_value) returning id into rid;
  perform realtime.send(jsonb_build_object('id', rid, 'kind', p_kind, 'game', p_game, 'name', left(p_name, 16), 'other', left(p_other, 16), 'value', p_value), 'live', 'live-events', true);
  delete from public.live_events where created_at < now() - interval '2 days';
end; $$;
revoke all on function public.live_emit(text, text, text, text, integer) from public, anon, authenticated;

-- Receive only. There is deliberately no insert policy on realtime.messages: no browser may broadcast or track
-- presence on any private topic.
drop policy if exists live_events_receive on realtime.messages;
create policy live_events_receive on realtime.messages for select to anon, authenticated
  using (realtime.topic() = 'live-events' and extension = 'broadcast');

-- 2) Room keys ------------------------------------------------------------------------------------------------
create table if not exists public.room_keys (
  key text not null check (key ~ '^k[A-Za-z0-9_-]{22}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (key, user_id)
);
create index if not exists room_keys_user_idx on public.room_keys (user_id, created_at);
alter table public.room_keys enable row level security; -- no policies: only the functions below read or write it
revoke all on table public.room_keys from public, anon, authenticated;

-- Binds a room key to the caller's own account. At most 20 new keys a day per account (a key changes only when the
-- browser's account changes or its storage is cleared).
create or replace function public.room_key_bind(p_key text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or p_key is null or p_key !~ '^k[A-Za-z0-9_-]{22}$' then return false; end if;
  if exists (select 1 from public.room_keys where key = p_key and user_id = me) then return true; end if;
  if (select count(*) from public.room_keys where user_id = me and created_at > now() - interval '1 day') >= 20 then return false; end if;
  insert into public.room_keys (key, user_id) values (p_key, me) on conflict do nothing;
  delete from public.room_keys where user_id = me and created_at < now() - interval '180 days';
  return true;
end; $$;

-- The account behind each of up to 16 room keys (keys bound by no account or by more than one are left out).
create or replace function public.room_key_owner(p_keys text[])
returns table (key text, uid uuid) language sql stable security definer set search_path = public as $$
  select k.key, (array_agg(k.user_id))[1]
  from public.room_keys k
  where k.key = any (coalesce(p_keys[1:16], '{}'))
  group by k.key
  having count(*) = 1
$$;

revoke all on function public.room_key_bind(text) from public, anon, authenticated;
revoke all on function public.room_key_owner(text[]) from public, anon, authenticated;
grant execute on function public.room_key_bind(text) to authenticated;
grant execute on function public.room_key_owner(text[]) to anon, authenticated;

notify pgrst, 'reload schema';
