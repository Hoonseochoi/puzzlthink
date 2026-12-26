-- 퍼즐하프: today's first three for the home banner (owner 12/27: "메인배너에는 오늘랭킹 1 2 3등 보이게").
-- half_lobby carries the same rows but also every board of the lobby, which is too much to run for each visit of the
-- home page; this reads the day's finished runs once. Names follow the rankings' own rule (half_day_rows: show_in_hall).
-- Applied by hand after 20280101003200_puzzle_half.sql. Running it twice changes nothing.
create or replace function public.half_top3() returns jsonb
language sql volatile security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('rank', r.rnk, 'name', public.half_nick(r.user_id), 'stone', public.effective_stone(r.user_id),
                                               'acc', public.half_acc(r.sum_err)) order by r.rnk), '[]'::jsonb)
    from public.half_day_rows(public.half_today()) r where r.rnk <= 3
$$;
revoke all on function public.half_top3() from public;
grant execute on function public.half_top3() to anon, authenticated;
notify pgrst, 'reload schema';
