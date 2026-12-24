# Web push

```
map taken ─ trigger ─┐
daily / region / ad ─┴▶ push_queue ─ push_tick (pg_cron, each minute) ─ pg_net ▶ POST /api/push/run (Worker)
                                                                                  │ push_claim: one merged message per member
     service worker (public/sw.js) ◀─ push service ◀─ encrypt + VAPID (WebCrypto) ┤ push_done: sent / failed / device gone
```

- The rules live in the database (`supabase/migrations/20280101001500_push.sql`): quiet hours 21:00–08:00 KST, two messages a day over
  all kinds, three hours apart, several waiting things in one message, a map taken back in the meantime left out.
- The takeover itself only does one small insert, and the trigger swallows every error; no network call is in a game's transaction.
- The words are in `src/lib/push/text.ts`, the ask cards' waiting rules in `src/lib/push/askRules.ts`, their places in `ASK_PLACES`
  (the end of a game marked NEW in `src/lib/gameGroups.ts` is one by itself).
- Every number is a row of `push_config`: `scripts/push/push.sh show`, `scripts/push/push.sh set <key> <value>`. No deploy.

## The switch that stops everything

```bash
scripts/push/push.sh off
```

Nothing is queued, claimed or sent from that second on, and what was waiting is thrown away. `asks off` hides the cards and the links.

## First deploy, in this order

1. Keys, once: `~/.config/puzzlthink/push/keys.json`. **Back the file up**: with other keys every device has to say yes again.
   ```bash
   scripts/push/push.sh keys
   ```
2. Migration (everything starts off):
   ```bash
   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -1 < supabase/migrations/20280101001500_push.sql
   ```
3. The database's half of the keys (public key, Worker address, token in Vault):
   ```bash
   scripts/push/push.sh db
   ```
4. Merge and deploy the code. Without the next step `/api/push/run` answers 404.
5. The Worker's half:
   ```bash
   scripts/push/push.sh secret
   ```
6. The minute job:
   ```bash
   scripts/push/push.sh cron
   ```
7. A rehearsal between 08:00 and 21:00 KST: only test messages go out.
   ```bash
   scripts/push/push.sh test-mode
   ```
   ```bash
   scripts/push/push.sh asks on
   ```
   Turn a switch on at `/ko/notifications` with your own account, then:
   ```bash
   scripts/push/push.sh test <nickname>
   ```
   It arrives within a minute or two. If not: `scripts/push/push.sh status`, `npx wrangler tail puzzlthink`, and
   `select * from net._http_response order by id desc limit 5` (202 is right, 404 means the token or secret is missing).
8. For real:
   ```bash
   scripts/push/push.sh on
   ```

Asking inside the Play app stays off until the new app version is out: `docs/play-store/08-push.md`.

## New-game news and the next episode (advertising)

Two kinds with a consent each (`news`, `episode`): a yes to one never turns on the other, and `push_news_log` keeps kind, time, place and
the words that were on the screen. The refusal button on such a push stops both.

Only by hand, and only after the owner approved the exact text. The law (정보통신망법 제50조, KISA 안내서) wants the sender's phone number or
address in every message, so nothing can be sent until it is set: `scripts/push/push.sh set news_contact "<phone or address>"`.

```bash
scripts/push/news.sh add news.json
```

For the next 퍼즐 크라임 episode add `"episode":"ep3"`: it goes to those who asked for 다음 편 소식 and have not played it early, and is refused
until that episode is open to every member (`ms_episode_cfg` = `series`). No story clue, no unreleased title, no date in the text.

`news.json` is `{"ko":["제목","내용"],"en":["Title","Body"],"path":"/puzzle-cube"}`. Then `show`, `approve` (after the owner's yes) and
`send`. "(광고)", the sender, the contact and the refusal line are added by themselves. At most `news_month_cap` (2) of a kind in 30 days, never at
night, only to members who turned it on, on devices that can show the refusal button. Consent is confirmed again every two years by itself.

## Checks

```bash
node --test scripts/push/push.test.ts scripts/push/ask.test.ts
```
```bash
supabase/tests/push/run.sh
```

The second runs on `ms_test` in one transaction and rolls it back.
