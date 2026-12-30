-- 명예의 전당 특전 (owner 12/30): from 500 points of the 누적 종합 score no ad when a game ends, from 1,000 points no ads at all,
-- for good, each with its icon (hp-500, hp-1000). Members from 100 points are told once, in a popup. A tier once reached is kept.

create table if not exists public.member_perks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier smallint not null default 0 check (tier between 0 and 2),
  tier1_at timestamptz,
  tier2_at timestamptz,
  seen_stage integer not null default 0 check (seen_stage in (0, 100, 500, 1000)),
  updated_at timestamptz not null default now()
);
alter table public.member_perks enable row level security;
revoke all on public.member_perks from public, anon, authenticated;

-- the two icon ids, added to the checks as they stand
do $$
declare c record; d text;
begin
  for c in select conname, conrelid::regclass as t, pg_get_constraintdef(oid) as def from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    if position('hp-(500|1000)' in c.def) > 0 then continue; end if;
    d := replace(c.def, '|ev-share|', '|hp-(500|1000)|ev-share|');
    if d = c.def then raise exception 'icon check not as expected: %', c.conname; end if;
    execute format('alter table %s drop constraint %I', c.t, c.conname);
    execute format('alter table %s add constraint %I %s', c.t, c.conname, d);
  end loop;
end $$;

/** After each count of piece_totals: new tiers and their icons. The perk popup tells of the icon, so it is not "new" twice. */
create or replace function public.perk_tick()
returns integer language plpgsql security definer set search_path to 'public' as $$
declare r record; n integer := 0;
begin
  for r in
    select t.user_id, case when t.score >= 1000 then 2 else 1 end as tier, coalesce(m.tier, 0) as had
      from public.piece_totals t left join public.member_perks m on m.user_id = t.user_id
     where t.score >= 500 and coalesce(m.tier, 0) < case when t.score >= 1000 then 2 else 1 end
  loop
    insert into public.member_perks as m (user_id, tier, tier1_at, tier2_at)
    values (r.user_id, r.tier, now(), case when r.tier = 2 then now() end)
    on conflict (user_id) do update set tier = excluded.tier, tier1_at = coalesce(m.tier1_at, now()), tier2_at = coalesce(m.tier2_at, excluded.tier2_at), updated_at = now();
    if r.had < 1 then perform public.grant_icon(r.user_id, 'hp-500'); end if;
    if r.tier = 2 then perform public.grant_icon(r.user_id, 'hp-1000'); end if;
    update public.profile_icons set seen = true where user_id = r.user_id and icon in ('hp-500', 'hp-1000');
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.perk_tick() from public, anon, authenticated;

/** The signed-in member's score, tier, place, and which popup (100 / 500 / 1000) they have not seen yet. */
create or replace function public.my_perks()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('score', s.score, 'tier', s.tier,
           'rank', case when s.score > 0 then (select count(*) + 1 from public.piece_totals x where x.score > s.score) end,
           'notice', case when s.tier = 2 and s.seen < 1000 then 1000 when s.tier >= 1 and s.seen < 500 then 500 when s.score >= 100 and s.seen < 100 then 100 end)
    from (select coalesce((select t.score from public.piece_totals t where t.user_id = auth.uid()), 0) as score,
                 coalesce((select m.tier from public.member_perks m where m.user_id = auth.uid()), 0) as tier,
                 coalesce((select m.seen_stage from public.member_perks m where m.user_id = auth.uid()), 0) as seen) s
   where auth.uid() is not null
$$;
revoke all on function public.my_perks() from public, anon;
grant execute on function public.my_perks() to authenticated;

create or replace function public.mark_perk_seen(p_stage integer)
returns void language sql security definer set search_path to 'public' as $$
  insert into public.member_perks as m (user_id, seen_stage)
  select auth.uid(), p_stage where auth.uid() is not null and p_stage in (100, 500, 1000)
  on conflict (user_id) do update set seen_stage = greatest(m.seen_stage, excluded.seen_stage), updated_at = now()
$$;
revoke all on function public.mark_perk_seen(integer) from public, anon;
grant execute on function public.mark_perk_seen(integer) to authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('piece-totals', '*/10 * * * *', 'select public.piece_totals_refresh(); select public.perk_tick()');
  end if;
end $$;
select public.perk_tick();
