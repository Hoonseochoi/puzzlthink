-- 퍼즐 크라임 in another language: an overlay on the Korean episode (structure only, no content here).
--
-- The Korean rows (ms_episodes, ms_locks) and every ms_* function stay as they are. A language is a table of
-- Korean string → its text; ms_in_lang calls the untouched function a player's screen would call and swaps the strings
-- of its answer. So one run belongs to one member in every language: progress, time, score, badges and rankings are
-- shared, and switching language mid-episode shows the same state in the other words. The content is a private seed.

create table if not exists public.ms_l10n (
  episode text not null,
  lang text not null check (lang ~ '^[a-z]{2}$'),
  k text not null,                       -- md5 of the Korean string
  txt text not null,
  primary key (episode, lang, k)
);
-- A typed answer that is a word: the player's word (lower case, letters and digits only) → the word the lock knows.
create table if not exists public.ms_l10n_words (
  episode text not null,
  lang text not null,
  lock text not null,
  word text not null check (word ~ '^[a-z0-9]+$'),
  ko text not null,
  primary key (episode, lang, lock, word)
);
-- An episode shows in a language only once its seed says it is whole (the seed checks with ms_l10n_missing first).
create table if not exists public.ms_l10n_ready (
  episode text not null,
  lang text not null,
  ready_at timestamptz not null default now(),
  primary key (episode, lang)
);
alter table public.ms_l10n enable row level security;
alter table public.ms_l10n_words enable row level security;
alter table public.ms_l10n_ready enable row level security;
revoke all on public.ms_l10n, public.ms_l10n_words, public.ms_l10n_ready from public, anon, authenticated;

-- Every string of a value, swapped where the language has it. A string it does not have stays Korean.
create or replace function public.ms_l10n_say(p_episode text, p_lang text, p jsonb) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare v text;
begin
  case jsonb_typeof(p)
    when 'string' then
      v := p #>> '{}';
      if v ~ '^[A-Za-z0-9_-]*$' then return p; end if; -- ids
      select txt into v from public.ms_l10n where episode = p_episode and lang = p_lang and k = md5(v);
      return case when found then to_jsonb(v) else p end;
    when 'array' then
      return (select coalesce(jsonb_agg(public.ms_l10n_say(p_episode, p_lang, e.value) order by e.n), '[]'::jsonb) from jsonb_array_elements(p) with ordinality e(value, n));
    when 'object' then
      return (select coalesce(jsonb_object_agg(e.key, case when jsonb_typeof(e.value) in ('string', 'array', 'object') then public.ms_l10n_say(p_episode, p_lang, e.value) else e.value end), '{}'::jsonb) from jsonb_each(p) e);
    else return p;
  end case;
end $$;

-- The Korean strings of an episode that a language still lacks (for the seed and for the maker; never for a player).
create or replace function public.ms_l10n_missing(p_episode text, p_lang text) returns setof text
language sql stable security definer set search_path to 'public' as $$
  with recursive src(v) as (
    select to_jsonb(e) from public.ms_episodes e where e.id = p_episode
    union all
    select jsonb_build_object('reveal', l.reveal, 'hints', l.hints) from public.ms_locks l where l.episode = p_episode
  ), walk(v) as (
    select v from src
    union all
    select x.v from walk w cross join lateral (
      select value as v from jsonb_array_elements(case when jsonb_typeof(w.v) = 'array' then w.v else '[]'::jsonb end)
      union all
      select value from jsonb_each(case when jsonb_typeof(w.v) = 'object' then w.v else '{}'::jsonb end)
    ) x
  )
  select distinct v #>> '{}' from walk
   where jsonb_typeof(v) = 'string' and v #>> '{}' ~ '[ㄱ-ㅎㅏ-ㅣ가-힣]'
     and not exists (select 1 from public.ms_l10n t where t.episode = p_episode and t.lang = p_lang and t.k = md5(v #>> '{}'))
$$;

/** Is this episode there in this language? */
create or replace function public.ms_lang_ready(p_episode text, p_lang text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.ms_l10n_ready where episode = p_episode and lang = p_lang)
$$;

-- The browser's one door for another language: the same call, the same rules, the answer in p_lang. Only the calls
-- that answer with words are here; the rest (pings, rankings, pictures) are the same in every language.
create or replace function public.ms_in_lang(p_lang text, p_fn text, p_args jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare a jsonb := coalesce(p_args, '{}'::jsonb); r uuid := (a ->> 'p_run')::uuid; ep text; code text := a ->> 'p_code'; w text; v jsonb;
begin
  ep := coalesce(a ->> 'p_episode', (select episode from public.ms_runs where id = r));
  -- these two are a member's own (their grants say so); a guest gets the same refusal through this door
  if p_fn in ('ms_skip', 'ms_redo') and auth.uid() is null then raise exception 'permission denied for function %', p_fn using errcode = '42501'; end if;
  if p_fn = 'ms_try' and code is not null then
    select ko into w from public.ms_l10n_words
     where episode = ep and lang = p_lang and lock = a ->> 'p_lock' and word = lower(regexp_replace(code, '[^[:alnum:]]', '', 'g'));
    if found then code := w; end if;
  end if;
  v := case p_fn
    when 'ms_start' then public.ms_start(p_episode => a ->> 'p_episode', p_fresh => (a ->> 'p_fresh')::boolean)
    when 'ms_state' then public.ms_state(p_run => r)
    when 'ms_try' then public.ms_try(p_run => r, p_lock => a ->> 'p_lock', p_code => code)
    when 'ms_present' then public.ms_present(p_run => r, p_line => a ->> 'p_line', p_card => a ->> 'p_card')
    when 'ms_combine' then public.ms_combine(p_run => r, p_a => a ->> 'p_a', p_b => a ->> 'p_b')
    when 'ms_event' then public.ms_event(p_run => r, p_event => a ->> 'p_event', p_late => (a ->> 'p_late')::boolean)
    when 'ms_hint' then public.ms_hint(p_run => r, p_target => a ->> 'p_target', p_tier => (a ->> 'p_tier')::integer, p_pay => a ->> 'p_pay')
    when 'ms_report2' then public.ms_report2(p_run => r, p_answers => a -> 'p_answers', p_evidence => a -> 'p_evidence')
    when 'ms_skip' then public.ms_skip(p_run => r, p_dry => (a ->> 'p_dry')::boolean)
    when 'ms_redo' then public.ms_redo(p_run => r)
    when 'ms_records' then public.ms_records(p_episode => a ->> 'p_episode')
  end;
  if v is null and p_fn not in ('ms_start', 'ms_state', 'ms_try', 'ms_present', 'ms_combine', 'ms_event', 'ms_hint', 'ms_report2', 'ms_skip', 'ms_redo', 'ms_records') then
    raise exception 'ms_in_lang: % is not a call of the game', left(p_fn, 40) using errcode = '22023';
  end if;
  -- a language that is not whole yet (or was turned off) answers in Korean, whoever asks
  if not public.ms_lang_ready(ep, p_lang) then return v; end if;
  return public.ms_l10n_say(ep, p_lang, v);
end $$;

revoke all on function public.ms_l10n_say(text, text, jsonb), public.ms_l10n_missing(text, text), public.ms_lang_ready(text, text), public.ms_in_lang(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.ms_lang_ready(text, text), public.ms_in_lang(text, text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
