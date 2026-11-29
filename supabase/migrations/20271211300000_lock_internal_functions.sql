-- Internal SECURITY DEFINER helpers are not for browsers: take EXECUTE away from public/anon/authenticated
-- (their migrations said so; the grants came back with the move to the self-hosted stack). The public wrappers
-- (challenge_top, hall_of_fame, open_ranking_top, hell_ai_record, …) keep theirs. Also: new functions in public
-- start closed, so each migration grants what the app calls on purpose.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = any (array[
              'slither_finish_checked','rpc_cache_put','rpc_cache_get','live_emit','live_name','take_online_snapshot',
              'rank_snapshot_ensure','rank_prev','slither_took','slither_owner_rows','challenge_rows','challenge_top_live',
              'hall_of_fame_live','hall_ranking','open_ranking_rows','live_on_result','live_on_hard_clear','live_on_slither',
              'handle_new_user','badge_on_result','badge_on_hard_clear','badge_on_hell_clear','grant_icon_2048_on_result',
              'mission_on_clear','mo_items_on_result','rls_auto_enable'])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
do $$ begin
  if exists (select 1 from pg_proc where proname = 'slither_finish_checked') then
    execute (select format('grant execute on function %s to service_role', p.oid::regprocedure) from pg_proc p where p.proname = 'slither_finish_checked' limit 1);
  end if;
end $$;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;
-- supabase_admin's defaults can only be changed by supabase_admin (done by hand on the live stack):
--   alter default privileges for role supabase_admin in schema public revoke execute on functions from public, anon, authenticated;
