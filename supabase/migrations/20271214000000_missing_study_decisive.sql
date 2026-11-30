-- 퍼즐 크라임 EP.1 「사라진 퍼즐 작가의 서재」 (missing_study), story rework: every suspect gets a motive and a
-- shaky alibi, and the accusation needs one decisive card (결정적 증거).
--
-- Data only: the run functions of 20271213000000_missing_study.sql are unchanged. This re-seeds episode 'ep1' (its
-- report key, evidence lists, combos, endings) and its locks (every reveal and hint), and adds two rows:
--   forgery    lock (word): the two words of the 유서 the author would never have got wrong → the 감정 card
--   decisive   hint-only row (kind 'report', like 'report'): hints ①②③ for the 결정적 증거 deduction
-- The report's 범인 now accepts only the decisive deduction as evidence: naming the right person on circumstantial
-- cards alone lands NORMAL, not TRUE. The other four endings work as before.
--
-- Runs in progress keep their solved locks, found cards and deductions; they see the new phone content on their next
-- call and can finish the new stage. Finished runs keep their result.
--
-- The seed itself is private (it holds the answers): build-sql.ts writes it outside git (scripts/missing-study/secret.ts).
-- Order: after 20271213000000_missing_study.sql. Idempotent (upserts). Do not re-run 20271213000000 after this one:
-- its seed is the first release's and would undo this.

-- BEGIN SEED
-- (EP.1 content for public.ms_episodes removed from the public repo: it lives in the private seed, ep1-seed.sql.)
-- (EP.1 content for public.ms_locks removed from the public repo: it lives in the private seed, ep1-seed.sql.)
-- END SEED

notify pgrst, 'reload schema';

-- Rollback: re-run the seed section of 20271213000000_missing_study.sql, then
--   delete from public.ms_locks where episode = 'ep1' and id in ('forgery', 'decisive');
