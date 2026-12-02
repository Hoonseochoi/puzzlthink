-- 한붓길 'fast' floor 8 s → 6 s (owner, 12/02). The fastest 7×7 player now clears in 7.6–10 s by hand (mouse,
-- uneven taps, no other signal), so 8 s flagged a genuine clear; the appeal was restored. The pace checks
-- (logic_pace: rate, bursts, even gaps, end gap) still apply to every run. Other games unchanged (live definition, 12/02).
begin;
create or replace function public.logic_floor_ms(p_game text)
 returns integer language sql immutable
as $$
  select case p_game when 'masyu' then 40000 when 'starbattle' then 12000 when 'binairo' then 20000 when 'onestroke' then 6000
                     when 'colorlink' then 5000 when 'magicswap' then 35000 when 'blockstack' then 40000 when 'blockglass' then 25000 when 'nonogram' then 50000 else 25000 end;
$$;
commit;
