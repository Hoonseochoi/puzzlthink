"""퍼즐띵크 사업보고서 — shared paths and helpers (stdlib only).

Everything private (facts, analyses, the built site) lives in $PUZZLTHINK_BIZ_DIR, outside this public repo:
  series.json                 one row of aggregates per KST day, refreshed every run
  days/<day>/facts.json       the day's numbers as they stood when its report was made (write-once)
  days/<day>/analysis.json    the analyst's text for that day (write-once)
  days/<day>/final.json       numbers that settle later: Search Console and GA (write-once)
  impact/<update id>.json     before/after results, one entry per window and metric (each write-once)
  events.json                 site-wide context the numbers cannot show ({start, end, label})
  site/                       the built page
"""
import datetime as dt
import json
import os

KST = dt.timezone(dt.timedelta(hours=9))
BIZ = os.path.expanduser(os.environ.get("PUZZLTHINK_BIZ_DIR", "~/.local/share/puzzlthink-bizreport"))
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
ARCHIVE_START = dt.date(2026, 12, 16)  # the day ads began: the first report
SERIES_START = dt.date(2026, 12, 1)
ADS_FIRST_FULL_DAY = "2026-12-17"  # ads went up on the evening of 12/16, so 12/16 is a partial day


def now():
    return dt.datetime.now(KST)


def yesterday():
    return now().date() - dt.timedelta(days=1)


def parse_day(arg):
    return yesterday() if arg in (None, "yesterday") else dt.date.fromisoformat(arg)


def shift(day, n):
    """'YYYY-MM-DD' moved by n days."""
    return str(dt.date.fromisoformat(str(day)) + dt.timedelta(days=n))


def days_between(a, b):
    a, b = dt.date.fromisoformat(str(a)), dt.date.fromisoformat(str(b))
    return [str(a + dt.timedelta(days=i)) for i in range((b - a).days + 1)]


def day_path(day, name):
    return os.path.join(BIZ, "days", str(day), name)


def load(path, default=None):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save(path, obj, once=False):
    """Atomic write. once=True refuses to replace a file that exists (the archive is never overwritten)."""
    if once and os.path.exists(path):
        raise FileExistsError(f"already in the archive: {path}")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(path + ".tmp", path)


def report_days():
    """Days that have a finished report (facts and analysis), oldest first."""
    root = os.path.join(BIZ, "days")
    if not os.path.isdir(root):
        return []
    return [d for d in sorted(os.listdir(root)) if os.path.exists(day_path(d, "facts.json")) and os.path.exists(day_path(d, "analysis.json"))]


def ratio(a, b, digits=4):
    return round(a / b, digits) if b else None
