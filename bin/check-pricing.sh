#!/usr/bin/env bash
# Audit documented unit prices and report advisory payment fees and monthly tiers.
# Requires Python 3.9+. Exit 1 for stale evidence and 2 for usage or scan failures.
# Both --max-age-days N and --max-age-days=N accept a nonnegative decimal integer.

set -euo pipefail

JSON=0
MAX_AGE_DAYS=''
usage() {
  printf 'Usage: bash bin/check-pricing.sh [--json] [--max-age-days N]\n' >&2
  exit 2
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --json) JSON=1 ;;
    --max-age-days | --max-age-days=*)
      [ -z "$MAX_AGE_DAYS" ] || usage
      if [ "$1" = --max-age-days ]; then
        [ "$#" -gt 1 ] || usage
        shift
        MAX_AGE_DAYS=$1
      else
        MAX_AGE_DAYS=${1#*=}
      fi
      [[ "$MAX_AGE_DAYS" =~ ^[0-9]+$ ]] || usage
      ;;
    *) usage ;;
  esac
  shift
done

SKILLS_ROOT="$(CDPATH='' cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$SKILLS_ROOT"
# shellcheck source=lib/emit-json.sh
. "$SKILLS_ROOT/bin/lib/emit-json.sh"
STAMP=$(emit_iso_ts)
META=''
if [ "$JSON" = 1 ]; then
  META=$(emit_meta_block "$PWD" "$STAMP" "$(emit_git_sha "$PWD")" default)
fi

exec python3 -I - "$STAMP" "$META" "${MAX_AGE_DAYS:-90}" <<'PY'
from datetime import date
import json
from pathlib import Path
import re
import sys

stamp, meta, threshold = sys.argv[1:]
unit = re.compile(
    r"\$[0-9]+(?:\.[0-9]+)?/(?:MTok|GB-month|M[ \t]+(?:requests|extra requests|rows-read|rows-written|reads|writes|CPU-ms))\b",
    re.IGNORECASE,
)
fee = re.compile(
    r"(?:(?<![0-9])[0-9]+(?:\.[0-9]+)?%[ \t]*\+[ \t]*\$?[0-9]+(?:\.[0-9]+)?¢?|\$[0-9]+(?:\.[0-9]+)?/(?:mo|month)\b)",
    re.IGNORECASE,
)
example = re.compile(
    r"preset|e\.g\.|example|illustrative|round up|~\$|(?:\$[0-9]+/){2,}",
    re.IGNORECASE,
)
annotation = re.compile(r"\bverified[ \t]+([0-9]{4}-[0-9]{2}-[0-9]{2})\b", re.IGNORECASE)


def inventory():
    yield from map(Path, ("CONVENTIONS.md", "SKILL_PROFILES.md", "README.md"))
    groups = sorted(p for p in Path(".").iterdir() if re.match(r"^[0-9]{2}-", p.name) and (p.is_dir() or p.is_symlink()))
    if not groups:
        raise ValueError("No numbered skill directories")
    for folder in [Path("rules"), *groups, Path("agents"), Path("commands"), Path("scripts")]:
        if folder.is_symlink():
            raise ValueError(f"Linked directory {folder}")
        suffix = ".sh" if folder.name == "scripts" else ".md"
        files = sorted(p for p in folder.iterdir() if p.suffix == suffix and not p.name.startswith("."))
        if not files:
            raise ValueError(f"No {suffix} sources in {folder}")
        for path in files:
            if folder.name == "agents" and path.is_symlink():
                target = path.readlink()
                if target.name != str(target) or (folder / target) not in files or (folder / target).is_symlink():
                    raise ValueError(f"Invalid agent alias {path}")
                continue
            yield path


def evidence(lines, index, today):
    # The nearest line wins. On a tie an invalid date wins, then the oldest date.
    for distance in range(4):
        ages = []
        for pos in {index - distance, index + distance}:
            if 0 <= pos < len(lines):
                for raw in annotation.findall(lines[pos]):
                    try:
                        age = (today - date.fromisoformat(raw)).days
                    except ValueError:
                        return -1
                    if age < 0:
                        return -1
                    ages.append(age)
        if ages:
            return max(ages)
    return None


def scan(today, limit):
    refs, undated = [], []
    dated = 0
    for path in inventory():
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Expected regular file {path}")
        try:
            text = path.read_text(encoding="utf-8-sig")
        except UnicodeDecodeError as error:
            raise ValueError(f"Invalid UTF-8 in {path}") from error
        if "\0" in text:
            raise ValueError(f"Unexpected NUL in {path}")
        lines = text.split("\n")
        for index, content in enumerate(lines):
            price = unit.search(content)
            advisory = fee.search(content) and not example.search(content)
            if not price and not advisory:
                continue
            age = evidence(lines, index, today)
            location = f"{path}:{index + 1}"
            if price:
                status = "unannotated" if age is None else "current" if 0 <= age <= limit else "stale"
                refs.append(dict(location=location, status=status, age_days=-1 if age is None else age, content=content[:80]))
            if advisory:
                if age is None or age < 0:
                    undated.append(location)
                else:
                    dated += 1
    return refs, undated, dated


try:
    max_age = int(threshold)
    refs, undated, dated = scan(date.fromisoformat(stamp[:10]), max_age)
except (OSError, ValueError) as error:
    print(f"Pricing scan failed: {error}", file=sys.stderr)
    sys.exit(2)

counts = {key: sum(row["status"] == key for row in refs) for key in ("current", "stale", "unannotated")}
status = int(counts["stale"] > 0)
summary = dict(total=len(refs), **counts, fee_tier_advisory=dated + len(undated),
               fee_tier_dated=dated, max_age_days=max_age, exit=status)
if meta:
    result = json.loads("{" + meta + "}")
    result.update(refs=refs, summary=summary)
    print(json.dumps(result, separators=(",", ":")))
else:
    for row in refs:
        age = row["age_days"]
        detail = f"{age}d" if age >= 0 else "missing" if row["status"] == "unannotated" else "invalid or future"
        print(f'  {row["status"]} ({detail}) {row["location"]}', file=sys.stderr)
    print("SUMMARY: {total} total · {current} current · {stale} stale · {unannotated} unannotated".format(**summary),
          file=sys.stderr)
    if status or counts["unannotated"]:
        print(f'Review unit prices within {max_age} days. Mark "verified YYYY-MM-DD" within ±3 lines.', file=sys.stderr)
    if summary["fee_tier_advisory"]:
        print(f'Fee/tier advisory · {dated} dated / {len(undated)} undated', file=sys.stderr)
        for location in undated:
            print(f"  {location}", file=sys.stderr)
sys.exit(status)
PY
