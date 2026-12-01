-- 금은동's own profile icons (gs-*, src/components/goldSilverBronze/GsbIcons.tsx), granted from its results. Apply after
-- 20271218200000_gold_silver_bronze.sql (the game id must be allowed in game_results first).
--
--   gs-win   저울방 첫 승     any win (AI match or friend room)                                       badge rank 66
--   gs-open  오픈 대전 저울   a win in an open room (detail.open, set by reportGame for open rooms)    badge rank 81
--   gs-kill  킬 웨이트        a win where I, as the opener, ended the game on kill weight (detail.kill) badge rank 85
--   gs-trio  결승의 금        sole first at a 3- or 4-player table against hard AIs (mode ai, difficulty hard, players ≥ 3)
--                                                                                                      badge rank 95
-- Kept for good (never revoked). Like the other badges (fw / ow / x-*): grant_badge() switches one on only over a plain
-- colour or a lower badge, and with no saved choice effective_stone() shows the best owned icon. The #1 crown
-- (c-gold_silver_bronze) and the 어려움 clear (x-gold_silver_bronze) need nothing here: their id patterns are allowed
-- and refresh_game_crowns / the hard-clear trigger already handle any game in their lists (20271218200000).
--
-- Changes to existing objects, patched from their LIVE definitions (each raises if the text it expects is missing):
--   CHECK profile_icons_icon_check / stone_choices_stone_check   + gs-(win|kill|open|trio)
--   badge_rank()                                                  + the four ranks above
-- New: gsb_icons_on_result() and its AFTER INSERT trigger on game_results (never blocks saving a game).
-- One transaction, idempotent. Rollback at the end.
begin;

do $$
declare
  c record;
  def text;
begin
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('gs-(win|kill|open|trio)' in def) = 0 then
      if position('|rw-(join' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '|rw-(join', '|gs-(win|kill|open|trio)|rw-(join');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('gs-trio' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'unexpected badge_rank: %', def; end if;
    def := replace(def, '    else null end;',
      '    when p_icon = ''gs-trio'' then 95' || chr(10) ||
      '    when p_icon = ''gs-kill'' then 85' || chr(10) ||
      '    when p_icon = ''gs-open'' then 81' || chr(10) ||
      '    when p_icon = ''gs-win'' then 66' || chr(10) ||
      '    else null end;');
    execute def;
  end if;
end $$;

create or replace function public.gsb_icons_on_result()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if new.game = 'gold_silver_bronze' and new.result = 'win' and new.user_id is not null then
    begin
      perform public.grant_badge(new.user_id, 'gs-win');
      if new.mode = 'friend' and coalesce(new.detail ->> 'open', '') = 'true' then perform public.grant_badge(new.user_id, 'gs-open'); end if;
      if coalesce(new.detail ->> 'kill', '') = 'true' then perform public.grant_badge(new.user_id, 'gs-kill'); end if;
      if new.mode = 'ai' and coalesce(new.detail ->> 'difficulty', '') = 'hard' and not (new.detail ? 'items')
         and coalesce(nullif(new.detail ->> 'players', ''), '0')::int >= 3 then
        perform public.grant_badge(new.user_id, 'gs-trio');
      end if;
    exception when others then null; -- never block saving the game
    end;
  end if;
  return new;
end; $function$;

revoke all on function public.gsb_icons_on_result() from public, anon, authenticated;

drop trigger if exists gsb_icons_on_result on public.game_results;
create trigger gsb_icons_on_result after insert on public.game_results for each row execute function public.gsb_icons_on_result();

commit;

notify pgrst, 'reload schema';

-- Rollback (deletes the gs-* icons people earned; check first):
--   begin;
--   drop trigger if exists gsb_icons_on_result on public.game_results; drop function if exists public.gsb_icons_on_result();
--   delete from public.stone_choices where stone like 'gs-%'; -- back to the best owned icon (effective_stone)
--   delete from public.profile_icons where icon like 'gs-%';
--   -- badge_rank: re-create it without the four "gs-" lines; CHECKs: replace '|gs-(win|kill|open|trio)' with '' (same DO block).
--   commit;
