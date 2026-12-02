-- HIDDEN MISSION · ALL HARD: every game with a 어려움 AI (26 with 금은동 and 초이스 홀덤), no longer "any 24".
-- Owner, 12/02: "26개". Players who already hold hm-hard keep it; check_clear_missions grants it from the next clear.
-- Keep in step with HARD_MISSION_NEED in src/lib/hardClear.ts.
begin;
create or replace function public.mission_hard_need() returns integer language sql immutable as $$ select 26 $$;
commit;
