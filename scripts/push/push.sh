#!/bin/bash
# Web push: keys, switches and numbers. The deploy order is in scripts/push/README.md.
#   keys               make the keys once (~/.config/puzzlthink/push/keys.json, never in git)
#   secret             give them to the Worker (secret PUSH_KEYS; the token too)
#   db                 give the database the public key, the token (Vault) and the Worker's address
#   cron | cron-off    run push_tick() every minute | stop it
#   on | off           sending, the master switch (off: nothing is queued or sent, and what waits is thrown away)
#   test-mode          only the messages of `test` go out
#   asks on|off        the ask cards and the settings page rows on the site
#   asks-app on|off    the same inside the Play app (docs/play-store/08-push.md first)
#   set <key> <value>  one number of push_config (`show` lists them)
#   test <nickname>    one test message to that member's own devices (sending has to be test or on)
#   show | status      the settings | devices, switches, today's messages, counts of the last 14 days
# PUSH_DB=ms_test runs the database parts on the test database.
set -euo pipefail
DB="${PUSH_DB:-postgres}"; DIR="$HOME/.config/puzzlthink/push"; KEYS="$DIR/keys.json"
SITE="${PUSH_SITE:-https://www.puzzlthink.com}"
q() { docker exec -i supabase-db psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 -q "$@"; }
key() { node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))[process.argv[2]])' "$KEYS" "$1"; }
need_keys() { [ -s "$KEYS" ] || { echo "no keys yet: $0 keys" >&2; exit 1; }; }
put() { q -v k="$1" -v v="$2" <<<"update public.push_config set value = :'v' where key = :'k' returning key || ' = ' || value;" -At | grep . || { echo "no such setting: $1" >&2; exit 1; }; }

case "${1:-}" in
keys)
  # New keys would silently cut off every device that already said yes, so they are never written over.
  [ ! -e "$KEYS" ] || { echo "$KEYS exists already; keep it" >&2; exit 1; }
  mkdir -p "$DIR"; chmod 700 "$DIR"
  (umask 077; node -e '
    const c = require("crypto"); const { publicKey, privateKey } = c.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const p = publicKey.export({ format: "jwk" }), b = (s) => Buffer.from(s, "base64url");
    process.stdout.write(JSON.stringify({ pub: Buffer.concat([Buffer.from([4]), b(p.x), b(p.y)]).toString("base64url"), priv: privateKey.export({ format: "jwk" }).d, token: c.randomBytes(32).toString("base64url") }));' > "$KEYS")
  echo "made $KEYS (back it up; public key $(key pub))" ;;
secret)
  need_keys; npx --yes wrangler@4 secret put PUSH_KEYS --name puzzlthink < "$KEYS" ;;
db)
  need_keys
  # through stdin, so the token is never on a command line
  { printf '\\set token %s\n\\set pub %s\n\\set url %s\n' "$(key token)" "$(key pub)" "$SITE/api/push/run"; cat <<'SQL'
begin;
select vault.update_secret(id, :'token') from vault.secrets where name = 'push_token' \g /dev/null
select vault.create_secret(:'token', 'push_token', 'the site Worker, /api/push/run (scripts/push)') where not exists (select 1 from vault.secrets where name = 'push_token') \g /dev/null
update public.push_config set value = :'pub' where key = 'vapid_public';
update public.push_config set value = :'url' where key = 'wake_url';
commit;
SQL
  } | q; echo "database ready ($DB)" ;;
cron)
  q -At <<<"select 'job ' || cron.schedule('push-tick', '* * * * *', 'select public.push_tick()');" ;;
cron-off)
  q -At <<<"select cron.unschedule('push-tick');" ;;
on) put sending on ;;
test-mode) put sending test ;;
off)
  put sending off
  q -At <<<"with d as (delete from public.push_queue returning 1) select 'thrown away: ' || count(*) from d;" ;;
asks|asks-app)
  case "${2:-}" in on|off) put "${1/-/_}" "$2" ;; *) echo "usage: $0 $1 on|off" >&2; exit 1 ;; esac ;;
set) [ $# -eq 3 ] || { echo "usage: $0 set <key> <value>" >&2; exit 1; }; put "$2" "$3" ;;
test)
  [ -n "${2:-}" ] || { echo "usage: $0 test <nickname>" >&2; exit 1; }
  q -v nick="$2" -At <<'SQL'
select public.push_enqueue(p.id, 'test', '{"t":"test"}', 'test', now(), now() + interval '1 day') from public.profiles p where p.nickname = :'nick' \g /dev/null
select case when count(*) = 0 then 'no such nickname' else 'queued for ' || count(d.id) || ' device(s); sending is ' || public.push_cfg('sending') || case when public.push_awake(now()) then '' else ', quiet hours until 08:00' end end
  from public.profiles p left join public.push_devices d on d.user_id = p.id where p.nickname = :'nick' ;
SQL
  ;;
show) q <<<"select key, value, note from public.push_config order by key;" ;;
status)
  q <<'SQL'
select value as sending, (select value from public.push_config where key = 'asks') as asks, (select value from public.push_config where key = 'asks_app') as asks_app,
       (select count(*) from public.push_queue) as waiting from public.push_config where key = 'sending';
select platform, locale, count(*) as devices, count(distinct user_id) as members from public.push_devices group by 1, 2 order by 3 desc;
select count(*) filter (where steal) as steal, count(*) filter (where daily) as daily, count(*) filter (where region) as region, count(*) filter (where news) as news, count(*) filter (where episode) as episode from public.push_prefs;
select day, state, kinds, count(*), count(opened_at) as opened from public.push_messages where day >= public.push_day(now()) - 2 group by 1, 2, 3 order by 1 desc, 4 desc;
select event, place, kind, sum(count) as last_14_days from public.push_stats_daily where day >= public.push_day(now()) - 14 group by 1, 2, 3 order by 1, 4 desc;
SQL
  ;;
*) sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
