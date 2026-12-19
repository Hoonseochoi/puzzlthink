-- 라이트업: the 'too fast' floor for a clear goes from 15 s to 8 s. Honest clears of easy 10×10 boards were landing
-- right at 15 s, and appeals with clean input traces showed real 9–12 s solves.

CREATE OR REPLACE FUNCTION public.logic_floor_ms(p_game text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case p_game when 'masyu' then 40000 when 'starbattle' then 12000 when 'binairo' then 20000 when 'onestroke' then 6000
                     when 'colorlink' then 5000 when 'magicswap' then 35000 when 'blockstack' then 40000 when 'blockglass' then 25000 when 'nurikabe' then 20000 when 'hitori' then 15000 when 'kenken' then 20000 when 'hexslither' then 30000 when 'lightup' then 8000 when 'kakuro' then 20000 when 'nonogram' then 50000 else 25000 end;
$function$;


notify pgrst, 'reload schema';
