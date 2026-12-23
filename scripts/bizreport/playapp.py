"""퍼즐띵크 사업보고서 — the Play Store app: who opened it (GA) and installs (Play Console's own monthly files).

Opens: Chrome gives the first page of every launch the referrer android-app://<package>, so GA can count the people who
came in through the app, from the day it went up. Installs: Play writes stats/installs/*_overview.csv to a private bucket
about four days late, so the page names the day they belong to and final.json gets the report day's own numbers later.
The bucket's name is private: play.json in $PUZZLTHINK_BIZ_DIR, {"bucket": "pubsite_prod_…"}.
"""
import csv
import io
import os
import urllib.parse

from common import BIZ, load

PACKAGE = "com.puzzlthink.app"
FIRST_DAY = "2026-11-27"
API = "https://storage.googleapis.com/storage/v1/b/"
COLS = {"installs": "Daily User Installs", "uninstalls": "Daily User Uninstalls", "active": "Active Device Installs"}


def opens(ga, a, b, iso):
    """day → people and visits that came in through the app."""
    a = max(str(a), FIRST_DAY)
    return {iso(d): {"users": int(u), "sessions": int(s)} for d, u, s in
            ga.rows(["date"], ["activeUsers", "sessions"], a, b, contains=("pageReferrer", f"^android-app://{PACKAGE}"))}


def parse(text):
    return {r["Date"]: {k: int(r[c]) for k, c in COLS.items()} for r in csv.DictReader(io.StringIO(text)) if r.get("Date")}


def installs(a, b):
    """day → {installs, uninstalls, active} for the months a…b, as far as Play has written them."""
    import google.auth
    from google.auth.transport.requests import AuthorizedSession
    bucket = load(os.path.join(BIZ, "play.json"), {}).get("bucket")
    if not bucket:
        raise RuntimeError("play.json 에 bucket 이 없어요")
    s = AuthorizedSession(google.auth.default(scopes=["https://www.googleapis.com/auth/cloud-platform"])[0])
    out, months = {}, sorted({str(a)[:7], str(b)[:7]})
    for m in months:
        name = f"stats/installs/installs_{PACKAGE}_{m.replace('-', '')}_overview.csv"
        r = s.get(f"{API}{bucket}/o/{urllib.parse.quote(name, safe='')}?alt=media", timeout=60)
        if r.status_code == 404:  # a new month's file appears a few days in
            continue
        r.raise_for_status()
        out.update(parse(r.content.decode("utf-16")))
    return out


def facts(series, day, change):
    """The app's part of a day's facts; None when neither source has anything."""
    get = lambda k: (lambda r: (r.get("app") or {}).get(k))
    known = [d for d in series if d <= day and get("active")(series[d]) is not None]
    f = {"users": change(series, day, get("users")), "sessions": change(series, day, get("sessions")), "store": store(series, max(known), change) if known else None}
    return f if known or f["users"]["value"] is not None else None


def store(series, day, change):
    get = lambda k: (lambda r: (r.get("app") or {}).get(k))
    return {"day": day, **{k: change(series, day, get(k)) for k in COLS}}
