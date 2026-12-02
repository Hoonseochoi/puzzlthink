-- 초이스 홀덤's own profile icons (ch-*, src/components/choiceHoldem/ChIcons.tsx), granted from its results. Apply after
-- 20271218500000_choice_holdem.sql (the game id must be allowed in game_results first). Independent of 금은동's
-- 20271218300000_gold_silver_bronze_icons.sql (either order).
--
--   ch-win   첫 초이스         any win (AI match or friend room)                                         badge rank 65
--   ch-open  오픈 대전 초이스  a win in an open room (detail.open, set by reportGame for open rooms)      badge rank 80
--   ch-five  단골 정복         has beaten each of the five 어려움 regulars (mode ai, difficulty hard, no items,
--                              detail.persona in sem/bawi/bulssi/yeou/geomi) at least once                badge rank 94
-- Kept for good (never revoked). Like the other badges (fw / ow / x-* / gs-*): grant_badge() switches one on only over a
-- plain colour or a lower badge, and with no saved choice effective_stone() shows the best owned icon. The #1 crown
-- (c-choice_holdem) and the 어려움 clear (x-choice_holdem) need nothing here: their id patterns are allowed and
-- refresh_game_crowns / the hard-clear trigger handle any game in their lists (20271218500000).
--
-- Changes to existing objects, patched from their LIVE definitions (each raises if the text it expects is missing):
--   CHECK profile_icons_icon_check / stone_choices_stone_check   + ch-(win|open|five)
--   badge_rank()                                                  + the three ranks above
-- New: ch_icons_on_result() and its AFTER INSERT trigger on game_results (never blocks saving a game).
-- One transaction, idempotent. Rollback at the end.
--
-- Trial (scratch copy or live in a transaction):
--   begin;
--   \i supabase/migrations/20271218600000_choice_holdem_icons.sql      -- (its own begin/commit: run the body without them)
--   select pg_get_constraintdef(oid) like '%ch-(win|open|five)%' from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check');
--   select public.badge_rank('ch-five'), public.badge_rank('ch-open'), public.badge_rank('ch-win');   -- 94, 80, 65
--   rollback;
begin;

do $$
declare
  c record;
  def text;
begin
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('ch-(win|open|five)' in def) = 0 then
      if position('|rw-(join' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '|rw-(join', '|ch-(win|open|five)|rw-(join');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('ch-five' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon = ''ch-five'' then 94' || chr(10) ||
      '    when p_icon = ''ch-open'' then 80' || chr(10) ||
      '    when p_icon = ''ch-win'' then 65' || chr(10) ||
      '    else null end;');
    execute def;
  end if;
end $$;

create or replace function public.ch_icons_on_result()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if new.game = 'choice_holdem' and new.result = 'win' and new.user_id is not null then
    begin
      perform public.grant_badge(new.user_id, 'ch-win');
      if new.mode = 'friend' and coalesce(new.detail ->> 'open', '') = 'true' then perform public.grant_badge(new.user_id, 'ch-open'); end if;
      if new.mode = 'ai' and coalesce(new.detail ->> 'difficulty', '') = 'hard' and not (new.detail ? 'items')
         and (select count(distinct r.detail ->> 'persona') from public.game_results r
               where r.user_id = new.user_id and r.game = 'choice_holdem' and r.mode = 'ai' and r.result = 'win'
                 and coalesce(r.detail ->> 'difficulty', '') = 'hard' and not (r.detail ? 'items')
                 and r.detail ->> 'persona' in ('sem', 'bawi', 'bulssi', 'yeou', 'geomi')) >= 5 then
        perform public.grant_badge(new.user_id, 'ch-five');
      end if;
    exception when others then null; -- never block saving the game
    end;
  end if;
  return new;
end; $function$;

revoke all on function public.ch_icons_on_result() from public, anon, authenticated;

drop trigger if exists ch_icons_on_result on public.game_results;
create trigger ch_icons_on_result after insert on public.game_results for each row execute function public.ch_icons_on_result();

commit;

notify pgrst, 'reload schema';

-- Rollback (deletes the ch-* icons people earned; check first):
--   begin;
--   drop trigger if exists ch_icons_on_result on public.game_results; drop function if exists public.ch_icons_on_result();
--   delete from public.stone_choices where stone like 'ch-%'; -- back to the best owned icon (effective_stone)
--   delete from public.profile_icons where icon like 'ch-%';
--   -- badge_rank: re-create it without the three "ch-" lines; CHECKs: replace '|ch-(win|open|five)' with '' (same DO block).
--   commit;
