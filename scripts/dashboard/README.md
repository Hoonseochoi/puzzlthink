# PUZZLTHINK 지표 대시보드

A private, chart-first page for the owner, refreshed every morning at 07:00 KST and served from
Cloudflare Pages behind Cloudflare Access. It is separate from the Next app and never touches `src/`.

```
collect.py  (uvx analytics-mcp env: DB via docker psql, GA4, Search Console)  → ~/.local/share/puzzlthink-dashboard/raw.json
build.py    (python3 stdlib: aligns series, KPI tiles, 인사이트 rules)          → ~/.local/share/puzzlthink-dashboard/site/{index.html,…,data.json}
publish.sh  collect → build → npx wrangler@4 pages deploy site --project-name puzzlthink-stats
com.puzzlthink.dashboard.plist  LaunchAgent template, 07:00 daily
dashboard/  the static page (vanilla JS, own tiny SVG chart kit, no CDN)
```

Data never enters the repo: raw.json, history.json and the built site live in `$PUZZLTHINK_DASH_DIR`
(default `~/.local/share/puzzlthink-dashboard`). Everything in them is a daily aggregate (counts and sums);
no user ids, nicknames, emails or IPs. The DB is read in one `begin transaction read only` SELECT.

Local preview without deploying:

```
scripts/dashboard/publish.sh --no-deploy
python3 -m http.server 8765 --bind 127.0.0.1 --directory ~/.local/share/puzzlthink-dashboard/site
```

## Metrics

| Section | Metric | Source |
|---|---|---|
| Tiles / trends | 방문자 (same browser once a day) | `daily_visits` |
| | GA 사용자, 신규, 세션, 페이지뷰, 참여 세션, 참여 시간 | GA4 `date` |
| | 플레이 판 수 (AI / 사람 / 혼자) | `game_plays_daily` (includes guests) |
| | 활동 회원 (logged-in DAU), 1인당 활동 시간 | `activity_days` |
| | 대전 기록을 남긴 회원 | `game_results` distinct users |
| | 가입, 닉네임 설정 | `profiles.created_at`, `nickname_set` |
| | 최대 동시 접속 (daily peak) | `online_snapshots` (from 11/20) |
| Traffic | 채널 (stacked area), 소스/매체 TOP 10 + change, 랜딩 페이지, 국가, 기기 | GA4 (room codes folded to `:id`) |
| Search | 클릭, 노출, CTR, 평균 순위 (daily); 검색어 TOP 20 and pages TOP 10 for 7 / prev 7 / 30 / 90 / all days | Search Console, `dataState: all` |
| Games | 게임별 판 수 + change; AI·사람·혼자; 오픈 대전 vs 친구 방 | `game_plays_daily`, `game_results` (mode friend, `detail.open`) |
| Signup | 퍼널: 방문자 → 가입 → 닉네임 → 1판 → 7일 안 재방문 → 10판 (nested) | `profiles`, `game_results`, `activity_days` |
| | 가입 경로 | `profiles.signup_source` |
| | 리텐션 코호트 D1/D2/D3/D7/D14/D30 | signup day × `activity_days` |
| When | 요일 × 시간 heatmap, last 28 days | GA4 `dateHour` sessions (DB plays as fallback) |
| Pieces | 주별 경쟁전: 참여자, 획득, 순 (`piece_race_rows`), 징표 지급 (`piece_token_grants`); daily 하드 AI 승리 (the piece rule), 피스·블랙피스 사용 | piece tables/functions |
| Challenge | 도전 맵 도전 by game (slitherlink + logic puzzles + 명제 바둑) | `slither_runs`, `logic_runs`, `prop_runs` |
| Community | 라운지 메시지 per day, 누적; 어려움 클리어 인증; 회원 수; 후원자 수 | `lounge_messages_id_seq` snapshots, `hard_clears`, `profiles`, `supporter_covers` |

KPI tiles compare the last finished day (yesterday, KST) with the average of the 7 days before it; Search Console tiles
use the latest day at least two days old, because its newest days are still filling in. Trend charts show the daily
value (faint) with its 7-day moving average (bold). The 30 / 90 / 전체 toggle scopes every chart and table below it.

## 인사이트 rules (build.py)

1. **Anomaly** — the last finished day vs the trailing 28 days (needs 7+): |z| ≥ 2 gives a sentence; a value above
   every day of the window is gathered into one "새 최고 기록" line.
2. **Week over week** — last 7 days vs the 7 before (needs 14 full days): ±15 % or more (and a minimum volume);
   the three largest only. Average search position: a move of 0.5 places or more.
3. **Movers** — games and source/medium, 7 days vs the 7 before: biggest riser and faller by absolute change,
   and anything that was absent last week ("새로 떴어요").
4. **Search queries** — biggest click gain and loss (≥ 20 clicks), and queries new to the top 20 by clicks.
5. **Retention** — the newest cohort (20+ members) with a finished D1 vs the mean of the 7 before: 5 %p or more.
6. **Data gaps** — any source that failed to collect is reported at the top.

Sorted by strength, at most nine.

## Known gaps

- 라운지: the DB keeps only the last 50 messages and ten minutes of send log, so past daily volume cannot be rebuilt.
  The collector snapshots the message-id counter each morning (`history.json`); the daily chart fills in from the
  second run onward (each value ≈ 07:00 → 07:00).
- GA4 holds data from 2026-02-23 but only a handful of test visits before 11/16; the charts start at the first day
  with real traffic, while the search tables' "all" window keeps everything.
- `game_plays_daily` and `daily_visits` start 2026-11-16, `online_snapshots` 2026-11-20.
