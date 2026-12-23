-- PUZZLTHINK app (Google Play), after its public release:
--   1. icon id app-welcome 「반가운 바둑알」: one welcome gift for every member who opens the app signed in
--   2. app_welcome_claim(): grants it, once; never revoked
--   3. app_review_done: members who said they reviewed the app on Play are never asked again, on any phone
-- The page side: src/components/playApp/AppWelcomeGift.tsx, AppWelcomeStone.tsx, AppReviewAsk.tsx, src/lib/appReview.ts.
--
--  * The database cannot tell the app from the website (the app is the same site in Chrome). app_welcome_claim() is only
--    called by the page in app mode; a member who calls it by hand gets the same gift, which costs nothing.
--  * The gift is not a reward for installing or for a review: nothing on the website or next to an install or review
--    button mentions it (Google Play policy), and app_review_mark() grants nothing.
--  * Deploy the frontend BEFORE applying this file: older pages do not know app-welcome (they would draw a plain stone).
--    Until it is applied the new pages get an error from both functions and simply try again on a later visit.
--
-- Apply by hand on the live DB:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -1 < supabase/migrations/20280101001100_app_welcome.sql
-- Undo:
--   drop function public.app_welcome_claim(), public.app_review_state(), public.app_review_mark();
--   drop table public.app_review_done;
--   delete from public.stone_choices where stone = 'app-welcome';
--   delete from public.profile_icons where icon = 'app-welcome';
--   and take '|app-welcome' out of both CHECK constraints (profile_icons_icon_check, stone_choices_stone_check).

-- ─── 1. Icon id app-welcome ─────────────────────────────────────────────────────────────────────────────────────
-- Both CHECK constraints are extended from their LIVE definitions at apply time, and only if the id is not there.
do $$
declare r record; v_new text;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
              and c.connamespace = 'public'::regnamespace
  loop
    if position('|app-welcome' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'app_welcome: unexpected definition of %: %', r.conname, r.def; end if;
    v_new := replace(r.def, ')$''::text', '|app-welcome)$''::text');
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, v_new);
  end loop;
  if (select count(*) from pg_constraint
       where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
         and connamespace = 'public'::regnamespace
         and pg_get_constraintdef(oid) like '%|app-welcome%') <> 2 then
    raise exception 'app_welcome: icon id constraints were not extended';
  end if;
end $$;

-- ─── 2. The welcome gift ────────────────────────────────────────────────────────────────────────────────────────
-- True the one time it is granted (seen = false, so the "새 아이콘" popup shows it), false ever after. Two calls at
-- once grant it once (the primary key). It goes on at once only over a basic colour or a first-step badge (rarity null
-- in src/components/match/rarity.ts); any rarer icon the member shows now stays on and is saved as their choice, as
-- grant_share_event_icon() does, so the newer icon cannot take its place in effective_stone().
create or replace function public.app_welcome_claim()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid(); v_cur text; v_new boolean;
begin
  if me is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.profile_icons where user_id = me and icon = 'app-welcome') then return false; end if;
  v_cur := public.effective_stone(me);
  insert into public.profile_icons (user_id, icon) values (me, 'app-welcome')
  on conflict (user_id, icon) do nothing
  returning true into v_new;
  if not coalesce(v_new, false) then return false; end if;
  insert into public.stone_choices (user_id, stone)
  values (me, case when v_cur is null or v_cur in ('black', 'white', 'red', 'blue')
                     or v_cur ~ '^(fw|ow|t[0-9]+|bt-1|td-5|pk-1|ps-1|cb-clear|gs-win|ch-win)$'
                   then 'app-welcome' else v_cur end)
  on conflict (user_id) do update set stone = excluded.stone, updated_at = now();
  return true;
end;
$$;

-- ─── 3. "Already reviewed", per member ──────────────────────────────────────────────────────────────────────────
-- The site cannot see who reviewed on Play: this is the member's own tap on 리뷰 남기러 가기 or 이미 남겼어요. Only the fact
-- and the time; it goes with the account.
create table if not exists public.app_review_done (
  user_id uuid primary key references auth.users (id) on delete cascade,
  done_at timestamptz not null default now()
);
alter table public.app_review_done enable row level security;
revoke all on public.app_review_done from public, anon, authenticated;

create or replace function public.app_review_state()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (select 1 from public.app_review_done where user_id = auth.uid()); $$;

create or replace function public.app_review_mark()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.app_review_done (user_id) values (auth.uid()) on conflict (user_id) do nothing;
end;
$$;

-- ─── 4. Grants ──────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.app_welcome_claim() from public, anon;
revoke all on function public.app_review_state() from public, anon;
revoke all on function public.app_review_mark() from public, anon;
grant execute on function public.app_welcome_claim() to authenticated;
grant execute on function public.app_review_state() to authenticated;
grant execute on function public.app_review_mark() to authenticated;
