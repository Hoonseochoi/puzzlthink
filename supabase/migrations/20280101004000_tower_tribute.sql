-- 퍼즐의 탑: a player who clears floor 100 is offered a tribute column, and picks the nickname and icon it will carry
-- (TowerTributePopup). The pick is the player's own nickname and icon on the whole site: update_profile and set_my_stone
-- do the saving and the checking, all in one transaction. One row per player; no row = not answered yet.
create table if not exists public.tower_tributes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  wants boolean not null,
  nickname text,
  stone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.tower_tributes enable row level security;
revoke all on public.tower_tributes from anon, authenticated;

-- 'none' (not at the top, or the column is already out), 'ask', 'yes' or 'no'
create or replace function public.tower_tribute_state(p_user uuid)
 returns text
 language sql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
  select case
    when p_user is null or not exists (select 1 from public.tower_progress t where t.user_id = p_user and t.best >= 100) then 'none'
    when exists (select 1 from public.column_subjects c where c.user_id = p_user and c.slug like '%-tower-100') then 'none'
    else coalesce((select case when r.wants then 'yes' else 'no' end from public.tower_tributes r where r.user_id = p_user), 'ask')
  end;
$function$;
revoke all on function public.tower_tribute_state(uuid) from public, anon, authenticated;
grant execute on function public.tower_tribute_state(uuid) to service_role;

create or replace function public.tower_tribute_me()
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
  select jsonb_build_object('state', public.tower_tribute_state(auth.uid()), 'nickname', public.member_nick(auth.uid()));
$function$;
revoke all on function public.tower_tribute_me() from public, anon;
grant execute on function public.tower_tribute_me() to authenticated, service_role;

create or replace function public.tower_tribute_save(p_wants boolean, p_nickname text default null, p_stone text default null)
 returns text
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare me uuid := auth.uid(); v_name text := nullif(btrim(coalesce(p_nickname, '')), '');
begin
  if me is null then raise exception 'sign_in'; end if;
  if p_wants is null then raise exception 'bad_choice'; end if;
  if public.tower_tribute_state(me) = 'none' then raise exception 'not_top'; end if;
  if p_wants then
    -- the same name again is no change (and is not checked again)
    if v_name is not null and v_name is distinct from public.member_nick(me) then
      if length(v_name) < 2 or length(v_name) > 16 then raise exception 'nickname_length'; end if;
      perform public.update_profile(v_name, null);
    end if;
    if nullif(p_stone, '') is not null and p_stone is distinct from public.effective_stone(me) then perform public.set_my_stone(p_stone); end if;
  end if;
  insert into public.tower_tributes as r (user_id, wants, nickname, stone)
  values (me, p_wants, case when p_wants then public.member_nick(me) end, case when p_wants then public.effective_stone(me) end)
  on conflict (user_id) do update set wants = excluded.wants, nickname = excluded.nickname, stone = excluded.stone, updated_at = now();
  return public.tower_tribute_state(me);
end $function$;
revoke all on function public.tower_tribute_save(boolean, text, text) from public, anon;
grant execute on function public.tower_tribute_save(boolean, text, text) to authenticated, service_role;
