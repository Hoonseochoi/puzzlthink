-- 슬리더링크 대항전: a hold on members whose clears were voided (rw_blocked), for the time until the anti-trace fix ships.
-- A held member can't start a region run (rw_start raises 'blocked'; the page shows its usual start error), and a run
-- they had already started takes nothing when it finishes (rw_on_finish returns 'blocked').
-- Rows are added and removed by hand (admin); `until` null means until removed. No browser change.
-- Patches rw_start and rw_on_finish from their LIVE definitions; raises if the text it expects is missing. Idempotent.

begin;

create table if not exists public.rw_blocked (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  until timestamptz
);
alter table public.rw_blocked enable row level security;
revoke all on public.rw_blocked from public, anon, authenticated;

create or replace function public.rw_is_blocked(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rw_blocked b where b.user_id = p_user and (b.until is null or b.until > now()));
$$;
revoke all on function public.rw_is_blocked(uuid) from public, anon, authenticated;

do $$
declare v_def text; v_old text; v_new text;
begin
  v_def := pg_get_functiondef('public.rw_start(integer)'::regprocedure);
  if position('rw_is_blocked' in v_def) = 0 then
    v_old := 'if auth.uid() is null then raise exception ''sign_in''; end if;';
    if position(v_old in v_def) = 0 then raise exception 'rw_start: expected text not found'; end if;
    v_new := v_old || E'\n  if public.rw_is_blocked(auth.uid()) then raise exception ''blocked''; end if;';
    execute replace(v_def, v_old, v_new);
  end if;

  v_def := pg_get_functiondef('public.rw_on_finish(uuid, text, uuid, boolean, integer, integer)'::regprocedure);
  if position('rw_is_blocked' in v_def) = 0 then
    v_old := 'if not p_ok then return v_base || jsonb_build_object(''result'', ''no_clear''); end if;';
    if position(v_old in v_def) = 0 then raise exception 'rw_on_finish: expected text not found'; end if;
    v_new := v_old || E'\n  if public.rw_is_blocked(p_user) then return v_base || jsonb_build_object(''result'', ''blocked''); end if;';
    execute replace(v_def, v_old, v_new);
  end if;
end $$;

commit;
