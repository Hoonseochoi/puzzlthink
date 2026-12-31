# 퍼즐띵크 사업보고서 (report.puzzlthink.com)

A private daily business report. A scheduled Claude task (`puzzlthink-bizreport-analyst`, 07:00 KST) collects yesterday's
numbers, writes the analysis and advice by hand, and adds the day to an archive that is never rewritten.

**This repo is public.** Code lives here; numbers, analyses and the built site live in
`$PUZZLTHINK_BIZ_DIR` (default `~/.local/share/puzzlthink-bizreport`) and are never committed.

## Commands

```bash
scripts/bizreport/run.sh todo                      # days that still have no report
scripts/bizreport/run.sh collect --day yesterday   # read-only pulls → days/<D>/facts.json (written once)
scripts/bizreport/run.sh brief   --day yesterday   # the day as text, with before/after results that came due
scripts/bizreport/run.sh check   --day yesterday   # is days/<D>/analysis.json complete and are its numbers real?
scripts/bizreport/run.sh publish                   # build, deploy, check that the login wall is up (--no-deploy: build only)
```

## Files

| File | What it does |
|---|---|
| `collect.py` | GA4, Search Console, AdSense (through `scripts/report/make_report.py`), the live DB (SELECT in a read-only transaction), merges to main and `gameUpdates.ts` notes |
| `adwatch.py` | odd ad clicks per unit and per buyer, and whether AdSense limits our ads; the page shows a warning and `check` wants "광고 클릭" in the summary |
| `stock.py` | days left in each consumable puzzle pool; below 14 the page shows a warning and `check` wants "재고" in the summary |
| `playapp.py` | the Play Store app: people who came in through it (GA referrer), installs, uninstalls and devices that have it (Play Console's files, about four days late) |
| `reviews.py` | new stars and reviews of the day per game and per star, and the texts (no authors) that the analyst sorts by topic |
| `impact.py` | before/after of each update: 3 vs 3 days, then 7 vs 7, ship day left out; usual swing, other games as a control, overlapping changes; results are written once |
| `report.py` | brief, check, site build |
| `publish.sh` | deploys the Worker `puzzlthink-bizreport`; `workers_dev` and preview URLs stay off |
| `../../bizreport/` | page (`index.html`, `app.js`, `style.css`; charts and base styles come from `dashboard/`) and `worker.js` |

Private folder: `series.json` (one row per day), `events.json` (site-wide events to keep in mind), `access.json`
(`{"team","aud"}` of the Access application), `play.json` (`{"bucket"}` of the Play Console reports), `published.json` (hash of each published analysis; `publish` stops if one changed),
`days/<D>/facts.json`, `days/<D>/analysis.json`, `days/<D>/final.json` (numbers that settle late), `impact/<update id>.json`.

## Access

Cloudflare Access protects the hostname (the application that also covers stats.puzzlthink.com, owner only).
`worker.js` verifies the Access token again on every request and answers 403 without it, so nothing is served if the Access
rule is ever removed.

## analysis.json

```jsonc
{
  "day": "2026-12-21", "mode": "daily", "written_at": "2026-12-22 07:10",
  "headline": "한 문장",                       // the one thing to know
  "summary": ["…"],                            // 2–5 lines
  "comments": { "traffic": "", "search": "", "engagement": "", "content": "", "ads": "", "impact": "",
                "app": "",                         // required whenever the brief has a 플레이스토어 앱 section
                "reviews": "" },                   // required when players left or changed a review that day
  "review_topics": [{                          // every review text in the brief, sorted by what it is about; the page counts them
    "name": "난이도", "feel": "good|bad|ask",   // short everyday Korean; good: praise, bad: complaint, ask: a wish
    "items": [0, 3]                            // the numbers in front of the texts; a text about two things goes in both
  }],                                          // leave it out when the brief lists no texts
  "updates": [{                                // what shipped that day, grouped the way a player or the owner would name it
    "id": "20261221-kebab-name", "title": "", "what": "", "category": "ads|game|content|seo|ux|event|infra",
    "prs": [603], "metrics": ["ads.viewability"]   // up to 4; what this change should move
  }],
  "advice": [{                                 // every group at least once; top: true marks the first thing to do
    "group": "fix|content|idea", "title": "", "why": "", "how": "", "top": true,
    "evidence": [{ "label": "", "path": "ads > units > pt-inline > click_share", "fmt": "num|num1|pct|pct1|pct2|usd|usd3|chg" }]
  }],
  "followup": [{ "title": "an earlier advice title", "note": "what happened since" }]   // optional
}
```

`path` walks the day's `facts.json` (plus `vs_prev`, `vs_avg7` on headline-style numbers); `check` prints any path or number it can't find.

Metric keys: `site.visits|signups|plays|members|reviews|return1|return7|newbie_return1` ·
`ga.users|sessions|engage_min|users_en|users_kr` · `ga.page.region_war|puzzle_tower|puzzle_crime|ranking` ·
`game.<id>.plays|members|return1` · `app.users|installs|uninstalls|active` · `ads.revenue|page_rpm|imp_rpm|impressions|viewability|ctr|imp_per_page` ·
`ads.unit.<pt-…>.revenue|impressions|viewability|ctr|clicks|imp_rpm` · `search.clicks|impressions|ctr` ·
`search.page.<path or prefix*>.clicks|impressions`
