-- 지역대전: how a solved board was touched (presses by kind and their spreads; src/lib/regionInput.ts), one row per run.
-- For looking at a run later. Nothing here changes a run, a cell or an account.
create table if not exists public.rw_input_notes (
  run_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('boards', 'slither', 'fog')),
  note jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.rw_input_notes enable row level security;
revoke all on public.rw_input_notes from anon, authenticated;
create index if not exists rw_input_notes_user on public.rw_input_notes (user_id, created_at desc);

create or replace function public.rw_input_note(p_run uuid, p_note jsonb)
 returns void
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare v_uid uuid := auth.uid(); v_kind text; v_note jsonb := '{}'::jsonb; k text;
begin
  if v_uid is null then raise exception 'sign_in'; end if;
  if p_note is null or jsonb_typeof(p_note) <> 'object' or length(p_note::text) > 1000 then return; end if;
  -- the player's own run, still open or just over
  select x.kind into v_kind from (
    select 'boards' as kind from public.rw_runs r where r.id = p_run and r.user_id = v_uid and (r.finished_at is null or r.finished_at > now() - interval '10 minutes')
    union all
    select 'slither' from public.slither_runs r where r.id = p_run and r.user_id = v_uid and r.kind = 'region' and (r.finished_at is null or r.finished_at > now() - interval '10 minutes')
    union all
    select 'fog' from public.fog_runs r where r.id = p_run and r.user_id = v_uid and r.mode = 'region' and (r.finished_at is null or r.finished_at > now() - interval '10 minutes')
  ) x limit 1;
  if v_kind is null then return; end if;
  -- only the known numbers are kept
  foreach k in array array['v', 'auto', 'down', 'mouse', 'touch', 'pen', 'synth', 'bare', 'part'] loop
    if jsonb_typeof(p_note -> k) = 'number' then v_note := v_note || jsonb_build_object(k, least(greatest((p_note ->> k)::numeric, 0), 1000000)::int); end if;
  end loop;
  foreach k in array array['moves', 'press'] loop
    if jsonb_typeof(p_note -> k) = 'array' then
      v_note := v_note || jsonb_build_object(k, (select coalesce(jsonb_agg(least(greatest(e::text::numeric, 0), 1000000)::int), '[]'::jsonb)
        from (select e from jsonb_array_elements(p_note -> k) with ordinality q(e, i) where jsonb_typeof(e) = 'number' order by i limit 3) z));
    end if;
  end loop;
  insert into public.rw_input_notes (run_id, user_id, kind, note) values (p_run, v_uid, v_kind, v_note) on conflict (run_id) do nothing;
end $function$;
revoke all on function public.rw_input_note(uuid, jsonb) from public, anon;
grant execute on function public.rw_input_note(uuid, jsonb) to authenticated, service_role;
