#!/bin/bash
# 퍼즐띵크 사업보고서: build the site from the private archive and deploy it to report.puzzlthink.com (behind Cloudflare Access).
#   publish.sh              build + deploy + check that a visitor without a login is stopped
#   publish.sh --no-deploy  build only; the site lands in $PUZZLTHINK_BIZ_DIR/site
# The Access application's team and audience come from $PUZZLTHINK_BIZ_DIR/access.json {"team": "...", "aud": "..."};
# without them nothing is deployed.
set -euo pipefail
DEPLOY=1; [ "${1:-}" = "--no-deploy" ] && DEPLOY=0
NODE_BIN="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | tail -1 || true)"
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.local/bin:${NODE_BIN:+$NODE_BIN:}/usr/bin:/bin:/usr/sbin:/sbin"
export TZ=Asia/Seoul
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
BIZ="${PUZZLTHINK_BIZ_DIR:-$HOME/.local/share/puzzlthink-bizreport}"
HOST=report.puzzlthink.com
log() { echo "[$(date '+%F %T')] $*"; }

LOCK="$BIZ/publish.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -n "$(find "$LOCK" -maxdepth 0 -mmin +60 2>/dev/null)" ]; then rmdir "$LOCK"; mkdir "$LOCK"; else log "another publish is running"; exit 1; fi
fi
trap 'rmdir "$LOCK"' EXIT

python3 "$HERE/report.py" build
[ "$DEPLOY" = 1 ] || { log "built $BIZ/site (not deployed)"; exit 0; }

TEAM="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["team"])' "$BIZ/access.json")"
AUD="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["aud"])' "$BIZ/access.json")"
[ -n "$TEAM" ] && [ -n "$AUD" ]
if [ -f "$HOME/.config/puzzlthink/dashboard.env" ]; then set -a; . "$HOME/.config/puzzlthink/dashboard.env"; set +a; fi

# Written fresh every run, so a stray config can never turn a public address on. The Worker runs before every file.
cp "$REPO/bizreport/worker.js" "$BIZ/worker.js"
cat > "$BIZ/wrangler.jsonc" <<JSON
{
  "name": "puzzlthink-bizreport",
  "main": "worker.js",
  "compatibility_date": "2026-11-27",
  "assets": { "directory": "./site", "binding": "ASSETS", "run_worker_first": true },
  "vars": { "TEAM": "$TEAM", "AUD": "$AUD" },
  "workers_dev": false,
  "preview_urls": false,
  "routes": [{ "pattern": "$HOST", "custom_domain": true }]
}
JSON
cd "$BIZ"
if ! npx --yes wrangler@4 deploy --config "$BIZ/wrangler.jsonc" >"$BIZ/deploy.out" 2>&1; then cat "$BIZ/deploy.out"; log "deploy failed"; exit 1; fi
python3 "$HERE/report.py" seal
log "deployed"

# A visitor without a login must land on the Access sign-in page, for the page and for the data.
for p in / /data/index.json; do
  loc=""
  for _ in 1 2 3 4 5 6; do
    loc="$(curl -s --doh-url https://1.1.1.1/dns-query -o /dev/null -w '%{http_code} %{redirect_url}' "https://$HOST$p" || true)"
    case "$loc" in "302 https://$TEAM.cloudflareaccess.com/"*) break ;; esac
    sleep 10
  done
  case "$loc" in
    "302 https://$TEAM.cloudflareaccess.com/"*) log "locked: $p" ;;
    *) log "NOT behind the Access login: $p → ${loc%%\?*}"; exit 1 ;;
  esac
done
