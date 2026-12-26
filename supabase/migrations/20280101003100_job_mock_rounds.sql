-- 취업띵크 모의고사 2~5회 (GSAT, NCS): their answer keys, section sizes and minutes in job_mock_keys, so that the server
-- can score them and 기록실 can rank them. Printed from the questions by scripts/job-think/keys.ts (--check compares).
-- Round 1 of each exam is in the list too and does not change.
--
-- Not applied automatically: run by hand on supabase-db, BEFORE the pages are deployed (without a key job_mock_start
-- refuses the mock; the exam still works, but that run is not recorded). Safe to run again.
-- Rollback: none needed. Keys of a mock that no page opens do nothing (job_mock_runs points at them, so do not delete).

begin;
set local lock_timeout = '4s';

insert into public.job_mock_keys (mock, answers, sizes, minutes) values
  ('gsat-1', array[1,0,4,0,1,1,1,1,2,4,2,0,0,2,2,2,4,2,1,0,4,2,4,2,2,4,3,4,0,0,0,4,4,3,1,0,0,4,1,1,3,1,3,0,1,0,4,1,4,3]::smallint[], array[20,30]::smallint[], array[30,30]::smallint[]),
  ('gsat-2', array[0,3,1,2,0,2,0,3,4,3,3,4,1,2,2,1,3,2,3,0,3,1,0,1,0,4,2,0,1,0,4,1,4,2,2,3,4,2,4,2,4,1,3,0,2,3,0,4,0,1]::smallint[], array[20,30]::smallint[], array[30,30]::smallint[]),
  ('gsat-3', array[3,2,2,3,0,3,1,4,4,2,3,0,1,3,1,2,4,0,1,1,2,1,4,4,4,3,0,1,2,2,2,1,2,4,2,0,2,4,1,1,4,0,4,3,1,4,2,2,3,2]::smallint[], array[20,30]::smallint[], array[30,30]::smallint[]),
  ('gsat-4', array[2,0,0,1,4,2,2,4,0,3,2,2,1,2,4,3,3,3,1,0,1,0,3,0,0,2,1,2,3,4,0,3,1,2,3,1,4,1,4,0,0,1,2,2,3,0,4,4,0,2]::smallint[], array[20,30]::smallint[], array[30,30]::smallint[]),
  ('gsat-5', array[2,1,0,4,4,2,4,0,2,3,3,2,1,2,3,2,1,1,3,3,4,1,2,4,3,4,4,0,1,0,1,3,1,3,1,2,3,0,4,1,1,0,1,3,0,3,4,2,2,1]::smallint[], array[20,30]::smallint[], array[30,30]::smallint[]),
  ('ncs-1', array[2,2,1,4,0,4,3,2,4,2,3,2,2,0,1,2,1,1,3,2,0,3,2,1,2,3,4,0,4,2]::smallint[], array[30]::smallint[], array[30]::smallint[]),
  ('ncs-2', array[3,0,2,4,1,2,0,4,1,3,3,0,2,4,3,2,3,1,2,0,2,1,2,2,0,4,4,3,0,3]::smallint[], array[30]::smallint[], array[30]::smallint[]),
  ('ncs-3', array[1,4,0,3,0,4,1,2,3,2,1,0,4,2,2,3,2,3,1,2,2,4,3,3,1,2,4,3,0,2]::smallint[], array[30]::smallint[], array[30]::smallint[]),
  ('ncs-4', array[2,3,1,0,4,3,2,1,0,4,0,2,1,4,3,3,0,3,0,1,3,3,1,3,3,4,0,1,0,1]::smallint[], array[30]::smallint[], array[30]::smallint[]),
  ('ncs-5', array[4,1,3,2,0,1,4,3,2,0,4,3,2,1,0,1,2,0,4,3,3,1,1,2,3,4,4,0,3,3]::smallint[], array[30]::smallint[], array[30]::smallint[])
on conflict (mock) do update set answers = excluded.answers, sizes = excluded.sizes, minutes = excluded.minutes;

commit;
