#!/bin/bash
# 퍼즐띵크 사업보고서: one entry point for the daily analyst (see README.md).
#   run.sh todo                         days that still have no report, oldest first
#   run.sh collect [--day YYYY-MM-DD]   pull the day's numbers (read-only) into $PUZZLTHINK_BIZ_DIR
#   run.sh brief   [--day YYYY-MM-DD]   print them, with the before/after results that came due, for the analyst
#   run.sh check   [--day YYYY-MM-DD]   validate days/<day>/analysis.json
#   run.sh publish [--no-deploy]        measure impacts, build the site, deploy it behind Cloudflare Access
set -euo pipefail
NODE_BIN="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | tail -1 || true)"
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.local/bin:${NODE_BIN:+$NODE_BIN:}/usr/bin:/bin:/usr/sbin:/sbin"
export TZ=Asia/Seoul
HERE="$(cd "$(dirname "$0")" && pwd)"
CMD="${1:-}"; shift || true
case "$CMD" in
  collect)
    export GOOGLE_APPLICATION_CREDENTIALS="$HOME/.config/gcloud/application_default_credentials.json" GOOGLE_CLOUD_PROJECT=master-magnet-331311
    exec uvx --python 3.12 --from analytics-mcp python -I "$HERE/collect.py" "$@" 2> >(grep -v ev_poll >&2) ;;
  todo|brief|check) exec python3 "$HERE/report.py" "$CMD" "$@" ;;
  publish) exec "$HERE/publish.sh" "$@" ;;
  *) sed -n '2,8p' "$0"; exit 2 ;;
esac
