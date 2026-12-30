-- 1,000점 「모든 광고 영구 제거」 is a New Year event (owner 12/31: 「새해이벤트라고해줘 1000개 광고영구제거는 1월31일까지 진행」):
-- whoever reaches 1,000 points by 1/31 24:00 KST keeps it for good; after that nobody new gets it. The 500-point perk stays open.
CREATE OR REPLACE FUNCTION public.perk_tick()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; n integer := 0;
  v_until constant timestamptz := '2027-02-01 00:15:00+09'; -- 1/31 24:00 KST, and one more count for what was won just before it
begin
  for r in
    select t.user_id, case when t.score >= 1000 and now() < v_until then 2 else 1 end as tier, coalesce(m.tier, 0) as had
      from public.piece_totals t left join public.member_perks m on m.user_id = t.user_id
     where t.score >= 500 and coalesce(m.tier, 0) < case when t.score >= 1000 and now() < v_until then 2 else 1 end
  loop
    insert into public.member_perks as m (user_id, tier, tier1_at, tier2_at)
    values (r.user_id, r.tier, now(), case when r.tier = 2 then now() end)
    on conflict (user_id) do update set tier = excluded.tier, tier1_at = coalesce(m.tier1_at, now()), tier2_at = coalesce(m.tier2_at, excluded.tier2_at), updated_at = now();
    if r.had < 1 then perform public.grant_icon(r.user_id, 'hp-500'); end if;
    if r.tier = 2 then perform public.grant_icon(r.user_id, 'hp-1000'); end if;
    update public.profile_icons set seen = true where user_id = r.user_id and icon in ('hp-500', 'hp-1000');
    n := n + 1;
  end loop;
  return n;
end $function$;
