-- Trial for 20271218700000_choice_holdem_rooms.sql in a throwaway postgres (never the live DB):
--   docker run --rm -d --name ch-scratch -m 384m -e POSTGRES_PASSWORD=x postgres:17
--   docker exec -i ch-scratch psql -U postgres -v ON_ERROR_STOP=1 < (stand-ins + migration + this file)
-- Plays a 3-seat round through every function and checks what each caller can and cannot see.
create or replace function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if not ok then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;

do $$
declare
  m jsonb; mid uuid; host text; k0 text; k1 text; k2 text; shared int[]; pub jsonb; mine jsonb; n int; cutter int; ok boolean;
  v_err text;
begin
  m := public.ch_new(3); mid := (m ->> 'match')::uuid; host := m ->> 'host';
  k0 := public.ch_take(mid, 0); k1 := public.ch_take(mid, 1); k2 := public.ch_take(mid, 2);
  perform pg_temp.check(public.ch_take(mid, 1) is null, 'a taken seat cannot be taken again');

  -- deal: only the host; same cards when asked twice
  begin perform public.ch_deal(mid, 1, 0, array[0,1,2], 'nothost'); v_err := null; exception when others then v_err := sqlerrm; end;
  perform pg_temp.check(v_err = 'host', 'deal needs the host key');
  shared := public.ch_deal(mid, 1, 0, array[0,1,2], host);
  perform pg_temp.check(cardinality(shared) = 3 and shared = public.ch_deal(mid, 1, 0, array[0,1,2], host), 'deal returns three shared cards, the same each time');

  -- each seat sees only its own card
  mine := public.ch_mine(mid, 1, k1);
  perform pg_temp.check(jsonb_array_length(mine -> 'cards') = 1 and mine -> 'split' = 'null'::jsonb, 'seat 1 sees its one card, no split');
  begin perform public.ch_mine(mid, 1, k0); v_err := null; exception when others then v_err := sqlerrm; end;
  perform pg_temp.check(v_err = 'key', 'another seat''s key reads nothing');
  pub := public.ch_public(mid, 1);
  perform pg_temp.check(pub -> 'shown' = '[]'::jsonb and pub ->> 'up' is null and not (pub::text like '%first_card%'), 'public: no private card');

  -- split: takers 1, 2, then the cutter 0
  n := public.ch_split(mid, 1, array[1,2,0], host);
  perform pg_temp.check(n = 3, 'split of three cards');
  mine := public.ch_mine(mid, 0, k0);
  perform pg_temp.check(jsonb_array_length(mine -> 'split') = 3, 'the cutter sees the three split cards');
  perform pg_temp.check(public.ch_mine(mid, 1, k1) -> 'split' = 'null'::jsonb, 'a taker does not see the split before it is laid');
  begin perform public.ch_lay(mid, 1, 1, k1, array[true,false,false]); v_err := null; exception when others then v_err := sqlerrm; end;
  perform pg_temp.check(v_err = 'cutter', 'only the cutter lays');
  begin perform public.ch_lay(mid, 1, 0, k0, array[true,true,true]); v_err := null; exception when others then v_err := sqlerrm; end;
  perform pg_temp.check(v_err = 'layout', 'at least one card face down');
  perform pg_temp.check(public.ch_lay(mid, 1, 0, k0, array[true,false,false]), 'cutter lays card 0 face up');
  pub := public.ch_public(mid, 1);
  perform pg_temp.check((pub -> 'up' ->> 0) is not null and (pub -> 'up' -> 1) = 'null'::jsonb and (pub -> 'up' -> 2) = 'null'::jsonb, 'public: only the face-up number');

  -- takes in order; the cutter keeps the last
  begin perform public.ch_pick(mid, 1, 2, k2, 1); v_err := null; exception when others then v_err := sqlerrm; end;
  perform pg_temp.check(v_err = 'turn', 'seat 2 waits for seat 1');
  perform pg_temp.check(public.ch_pick(mid, 1, 1, k1, 2), 'seat 1 takes face-down card 2');
  perform pg_temp.check(public.ch_auto_pick(mid, 1, 2, host), 'seat 2 runs out of time: the face-up card 0');
  pub := public.ch_public(mid, 1);
  perform pg_temp.check(pub -> 'took' = '[2, 0, 1]'::jsonb, 'took = [seat 2, cutter 0, seat 1]');
  perform pg_temp.check(jsonb_array_length(public.ch_mine(mid, 1, k1) -> 'cards') = 2, 'seat 1 now holds two cards');

  -- showdown: seats 0 and 1 show, seat 2 does not (folded): never shown
  perform pg_temp.check(cardinality(public.ch_reveal(mid, 1, 0, k0)) = 2, 'seat 0 shows');
  perform pg_temp.check(cardinality(public.ch_reveal(mid, 1, 1, k1)) = 2, 'seat 1 shows');
  pub := public.ch_public(mid, 1);
  perform pg_temp.check(jsonb_array_length(pub -> 'shown') = 2 and not exists (select 1 from jsonb_array_elements(pub -> 'shown') e where (e ->> 'seat')::int = 2), 'public: shown hands only, seat 2 hidden');

  -- next round from a fresh deck; auto lay
  shared := public.ch_deal(mid, 2, 1, array[0,1], host);
  perform pg_temp.check(public.ch_split(mid, 2, array[0,1], host) = 2, 'heads-up split');
  perform pg_temp.check(public.ch_auto_lay(mid, 2, host), 'auto lay: first up');
  perform pg_temp.check((public.ch_public(mid, 2) -> 'up' -> 1) = 'null'::jsonb, 'auto lay leaves the second card down');
  perform pg_temp.check(public.ch_pick(mid, 2, 0, k0, 1), 'seat 0 takes the face-down card; cutter 1 keeps the other');
  perform pg_temp.check(public.ch_public(mid, 2) -> 'took' = '[1, 0]'::jsonb, 'took = [cutter 1, seat 0]');
  begin perform public.ch_deal(mid, 1, 0, array[0,1], host); v_err := 'none'; exception when others then v_err := sqlerrm; end;
  perform pg_temp.check(v_err = 'none', 'an old round is returned as it was (no re-deal)');
  -- no table is readable directly
  perform pg_temp.check(not has_table_privilege('anon', 'public.ch_cards', 'select') and not has_table_privilege('authenticated', 'public.ch_rounds', 'select'), 'tables closed to anon/authenticated');
  raise notice 'ALL CHECKS PASSED';
end $$;
