#!/bin/bash
# PUZZLTHINK 지표 대시보드: collect → build → deploy to a Cloudflare Worker at stats.puzzlthink.com (behind Cloudflare Access).
#
#   scripts/dashboard/publish.sh               # once per KST day (a second run that day exits quietly)
#   scripts/dashboard/publish.sh --force       # run again today anyway
#   scripts/dashboard/publish.sh --no-deploy   # collect + build only; the site lands in $DASH/site
#
# Run by the LaunchAgent com.puzzlthink.dashboard at 07:00 KST (scripts/dashboard/com.puzzlthink.dashboard.plist).
# Data and the built site stay outside the repo in $PUZZLTHINK_DASH_DIR (default ~/.local/share/puzzlthink-dashboard).
# Cloudflare credentials: ~/.config/puzzlthink/dashboard.env (CLOUDFLARE_API_TOKEN with Pages:Edit, CLOUDFLARE_ACCOUNT_ID)
# if present, else wrangler's own login. Nothing secret is printed.
set -euo pipefail

FORCE=0; DEPLOY=1
for a in "$@"; do
  case "$a" in
    --force) FORCE=1 ;;
    --no-deploy) DEPLOY=0 ;;
    *) echo "unknown option: $a" >&2; exit 2 ;;
  esac
done

# launchd starts with a bare PATH: add docker, uvx and the newest nvm node.
NODE_BIN="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | tail -1 || true)"
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.local/bin:${NODE_BIN:+$NODE_BIN:}/usr/bin:/bin:/usr/sbin:/sbin"

REPO="$(cd "$(dirname "$0")/../.." && pwd)"
DASH="${PUZZLTHINK_DASH_DIR:-$HOME/.local/share/puzzlthink-dashboard}"
PROJECT="${PUZZLTHINK_PAGES_PROJECT:-puzzlthink-stats}"
TODAY="$(TZ=Asia/Seoul date +%F)"
mkdir -p "$DASH"
log() { echo "[$(TZ=Asia/Seoul date '+%F %T')] $*"; }

# One run at a time (mkdir is atomic); a lock older than two hours is from a crashed run.
LOCK="$DASH/publish.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -n "$(find "$LOCK" -maxdepth 0 -mmin +120 2>/dev/null)" ]; then
    log "removing stale lock"; rm -rf "$LOCK"; mkdir "$LOCK"
  else
    log "another run is in progress — skipping"; exit 0
  fi
fi
trap 'rm -rf "$LOCK"' EXIT

# Once per day: launchd re-fires a missed 07:00 job on wake, and a manual run may already have published.
if [ "$FORCE" != 1 ] && [ "$DEPLOY" = 1 ] && [ "$(cat "$DASH/last_success" 2>/dev/null || true)" = "$TODAY" ]; then
  log "already published today ($TODAY) — use --force to publish again"; exit 0
fi

log "collect"
if ! GOOGLE_APPLICATION_CREDENTIALS="$HOME/.config/gcloud/application_default_credentials.json" \
     GOOGLE_CLOUD_PROJECT=master-magnet-331311 PUZZLTHINK_DASH_DIR="$DASH" \
     uvx --python 3.12 --from analytics-mcp python -I "$REPO/scripts/dashboard/collect.py" >"$DASH/collect.out" 2>&1; then
  grep -v ev_poll "$DASH/collect.out" || true
  log "collect failed (every source)"; exit 1
fi
grep -v ev_poll "$DASH/collect.out" || true
python3 -c 'import json,sys; e=json.load(open(sys.argv[1])).get("errors"); print("collect errors:", e) if e else None' "$DASH/raw.json"

log "build"
PUZZLTHINK_DASH_DIR="$DASH" python3 "$REPO/scripts/dashboard/build.py" --raw "$DASH/raw.json" --out "$DASH/site"

if [ "$DEPLOY" != 1 ]; then log "built $DASH/site (not deployed)"; exit 0; fi

if [ -f "$HOME/.config/puzzlthink/dashboard.env" ]; then
  set -a; . "$HOME/.config/puzzlthink/dashboard.env"; set +a
fi
log "deploy worker $PROJECT (static assets, stats.puzzlthink.com only, no workers.dev)"
# Cloudflare folded Pages into Workers: deploy the site as a Worker with static assets. The config is written fresh
# every run so a stray wrangler file in $DASH can never turn the public workers.dev address back on.
cat > "$DASH/wrangler.jsonc" <<JSON
{
  "name": "$PROJECT",
  "compatibility_date": "2026-11-27",
  "assets": { "directory": "./site" },
  "workers_dev": false,
  "preview_urls": false,
  "routes": [{ "pattern": "stats.puzzlthink.com", "custom_domain": true }]
}
JSON
cd "$DASH"
if ! npx --yes wrangler@4 deploy --config "$DASH/wrangler.jsonc" >"$DASH/deploy.out" 2>&1; then
  cat "$DASH/deploy.out"; log "deploy failed"; exit 1
fi
cat "$DASH/deploy.out"
echo "$TODAY" > "$DASH/last_success"
log "done"
