#!/bin/sh
# Uploads the mock exam PDFs to the private bucket job-pdf (migration 20280101003000_job_pdf_bucket.sql comes first).
#   SERVICE_KEY=<service role key> sh scripts/job-think/upload-pdf.sh [folder]     folder: default reports/job-think/pdf
# API: the Supabase address (default https://api.puzzlthink.com). Safe to run again: a file is replaced.
set -eu
DIR="${1:-reports/job-think/pdf}"; API="${API:-https://api.puzzlthink.com}"
: "${SERVICE_KEY:?set SERVICE_KEY}"
CFG="$(mktemp)"; trap 'rm -f "$CFG"' EXIT; chmod 600 "$CFG"
printf 'header = "Authorization: Bearer %s"\nheader = "apikey: %s"\n' "$SERVICE_KEY" "$SERVICE_KEY" > "$CFG"   # not on the command line
for f in "$DIR"/*-mock-*.pdf; do
  n="$(basename "$f")"
  # signed addresses answer with Expires at their own end, so a cache on the way keeps a file no longer than that minute
  code="$(curl -sS -o /dev/null -w '%{http_code}' -K "$CFG" -X POST -H 'content-type: application/pdf' -H 'cache-control: no-store' -H 'x-upsert: true' --data-binary "@$f" "$API/storage/v1/object/job-pdf/$n")"
  # without a signed address nobody gets it
  open="$(curl -sS -o /dev/null -w '%{http_code}' "$API/storage/v1/object/public/job-pdf/$n")"
  echo "$n: upload $code, public address $open (must not be 200)"
  [ "$code" = 200 ] && [ "$open" != 200 ]
done
