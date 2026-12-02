-- 금은동 어려움: the opponents' counting help (remaining weight, gold/silver/bronze ranges, 추리 노트) is covered in a
-- hard AI match. A member may open it for the rest of that match for 2, paid like every 피스 item: 현자의 징표 first,
-- then this week's 피스 (the piece_spend_split trigger of 20271203000000_piece_tokens.sql splits the spend row).
-- Rules on the page: src/lib/goldSilverBronzePeek.ts (GSB_PEEK). Apply after 20271202000000_item_spends.sql.
--
--   gsb_item_cfg()      price and per-match cap (mirrors GSB_PEEK in src/lib/goldSilverBronzePeek.ts).
--   gsb_item_state()    internal: { pieces, tokens, black_pieces, uses: { item: n } } for one match.
--   gsb_use_item()      members: charges one item in one hard AI match. A nonce per tap, and the cap of one per match,
--                       mean a double tap, a retry or a second tap in the same match never charges twice (the repeat is
--                       answered ok with "again"). Short balance: { ok: false, error: 'funds' }, nothing charged.
--   gsb_items_on_result BEFORE INSERT on game_results: a 금은동 AI result gets detail.items from item_uses of its match
--                       (detail.gid), even if the browser left the flag out. (report_game_result marks it too, from the
--                       ticket's time and the gid; this trigger covers any other insert path.)
--
-- What an item game loses comes from the shared rules, unchanged here: is_hard_clear() is false when detail ? 'items'
-- (no certificate, no x-/hc icons, no HIDDEN MISSION), piece_period_pieces / lounge_pieces skip it (no 피스),
-- hall_ranking skips it (no 명예의 전당 win, so no crown), and gsb_icons_on_result already skips gs-trio for it.
-- gs-win / gs-kill are kept: they are given for any win, normal AI and rooms included, and certify no hard skill.
--
-- The match runs in the browser: the server cannot see whether the counting was really opened. It only charges once,
-- logs (user id, game, item, cost, match id, level, round: no nickname / email / IP) and keeps item games out of what
-- certifies skill. Idempotent. Rollback at the end.

create or replace function public.gsb_item_cfg()
returns jsonb language sql immutable as $$
  select '{"peek":{"currency":"piece","price":2,"cap":1,"levels":["hard"]}}'::jsonb
$$;

create or replace function public.gsb_item_state(p_user uuid, p_match text)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'pieces', public.piece_balance(p_user), 'tokens', public.piece_token_balance(p_user), 'black_pieces', public.black_piece_balance(p_user),
    'uses', coalesce((select jsonb_object_agg(u.item, u.n) from (select item, count(*) as n from public.item_uses
       where user_id = p_user and game = 'gold_silver_bronze' and match = p_match group by item) u), '{}'::jsonb));
$$;
revoke all on function public.gsb_item_state(uuid, text) from public, anon, authenticated;

-- Charge for one item in one AI match. Answers { ok, again?, error?, pieces, tokens, black_pieces, uses: { item: n } }.
-- error: signin | item | level | match | funds.
create or replace function public.gsb_use_item(p_match text, p_item text, p_level text, p_move integer, p_nonce uuid)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  uid uuid := auth.uid();
  spec jsonb := public.gsb_item_cfg() -> p_item;
  used integer; left_n integer; use_id uuid := gen_random_uuid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'signin'); end if;
  if spec is null then return jsonb_build_object('ok', false, 'error', 'item'); end if;
  if p_level is null or not (spec -> 'levels') ? p_level then return jsonb_build_object('ok', false, 'error', 'level'); end if;
  if p_match is null or p_match !~ '^[a-z0-9]{4,16}$' or p_nonce is null then return jsonb_build_object('ok', false, 'error', 'match'); end if;
  perform pg_advisory_xact_lock(hashtext('wallet:' || uid::text));
  -- The same tap again (a retry, a double tap that got through): already charged, nothing more.
  if exists (select 1 from public.item_uses u where u.user_id = uid and u.nonce = p_nonce) then
    return jsonb_build_object('ok', true, 'again', true) || public.gsb_item_state(uid, p_match);
  end if;
  -- Already opened in this match (another tap, another tab): it stays open, nothing more is charged.
  select count(*) into used from public.item_uses u where u.user_id = uid and u.game = 'gold_silver_bronze' and u.match = p_match and u.item = p_item;
  if used >= (spec ->> 'cap')::int then return jsonb_build_object('ok', true, 'again', true) || public.gsb_item_state(uid, p_match); end if;
  left_n := public.spend_currency(uid, spec ->> 'currency', (spec ->> 'price')::int, 'gold_silver_bronze', p_item, use_id);
  if left_n < 0 then return jsonb_build_object('ok', false, 'error', 'funds') || public.gsb_item_state(uid, p_match); end if;
  insert into public.item_uses (id, user_id, game, item, currency, cost, match, level, move_no, nonce)
  values (use_id, uid, 'gold_silver_bronze', p_item, spec ->> 'currency', (spec ->> 'price')::int, p_match, p_level,
          greatest(0, least(coalesce(p_move, 0), 500)), p_nonce);
  return jsonb_build_object('ok', true) || public.gsb_item_state(uid, p_match);
end $$;
revoke all on function public.gsb_use_item(text, text, text, integer, uuid) from public, anon;
grant execute on function public.gsb_use_item(text, text, text, integer, uuid) to authenticated;

-- An item game is marked on the server too: a 금은동 AI result gets detail.items from the log of its match.
create or replace function public.gsb_items_on_result()
returns trigger language plpgsql security definer set search_path to 'public'
as $$
declare n integer;
begin
  if new.game = 'gold_silver_bronze' and new.mode = 'ai' and coalesce(new.detail ->> 'gid', '') <> '' then
    select count(*) into n from public.item_uses u where u.user_id = new.user_id and u.game = 'gold_silver_bronze' and u.match = new.detail ->> 'gid';
    if n > 0 then new.detail := coalesce(new.detail, '{}'::jsonb) || jsonb_build_object('items', n); end if;
  end if;
  return new;
end $$;
revoke all on function public.gsb_items_on_result() from public, anon, authenticated;
drop trigger if exists gsb_items_on_result on public.game_results;
create trigger gsb_items_on_result before insert on public.game_results for each row execute function public.gsb_items_on_result();

notify pgrst, 'reload schema';

-- Rollback (spends already made stay in piece_spends; delete those rows, reason 'gold_silver_bronze:peek', to give them back):
--   drop trigger if exists gsb_items_on_result on public.game_results;
--   drop function if exists public.gsb_items_on_result(), public.gsb_use_item(text, text, text, integer, uuid),
--     public.gsb_item_state(uuid, text), public.gsb_item_cfg();
