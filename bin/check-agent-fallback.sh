#!/usr/bin/env bash
# Check local Opus fallback metadata, including tracked agent aliases.
# Usage: bash bin/check-agent-fallback.sh [--json]
# Requires Python 3 and PyYAML, shared with the profile reader.

set -euo pipefail

JSON=0
for arg in "$@"; do
  case "$arg" in
    --json) JSON=1 ;;
    *)
      printf 'Usage: bash bin/check-agent-fallback.sh [--json]\n' >&2
      exit 2
      ;;
  esac
done

SKILLS_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$SKILLS_ROOT"
# shellcheck source=lib/emit-json.sh
. "$SKILLS_ROOT/bin/lib/emit-json.sh"

META=''
if [[ "$JSON" == 1 ]]; then
  META=$(emit_meta_block "$PWD" "$(emit_iso_ts)" "$(emit_git_sha "$PWD")" default)
fi

exec python3 -B - "$META" <<'PY'
import json
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path("bin/lib").resolve()))
from agent_metadata import read_profile

meta = sys.argv[1]
drift = []
compliant = 0
efforts = {"low", "medium", "high", "xhigh", "max"}


def report(agent, reason):
    drift.append({"agent": agent, "missing": reason})
    if not meta:
        print(f"  ✗ {agent} — missing or invalid {reason}", file=sys.stderr)


def tier(value, name):
    return isinstance(value, str) and re.fullmatch(
        rf"(?:{name}|claude-{name}-[0-9]+(?:-[0-9]+)*)(?:\[1m\])?", value
    ) is not None


def field(fields, name, alternate):
    value = fields.get(name, fields.get(alternate))
    if alternate in fields and value != fields[alternate]:
        return None
    return value if isinstance(value, str) else None


directory = Path("agents")
if not directory.is_dir() or directory.is_symlink():
    report("agents", "directory")
else:
    profiles = sorted(path for path in directory.iterdir() if path.suffix == ".md")
    if not profiles:
        report("agents", "profiles")
    for path in profiles:
        try:
            fields = read_profile(path)
        except (ValueError, OSError):
            report(path.stem, "frontmatter")
            continue
        model = fields.get("model")
        if not tier(model, "opus"):
            if not any(tier(model, name) for name in ("sonnet", "haiku")):
                report(path.stem, "model")
            continue
        missing = []
        effort = fields.get("effort")
        if not isinstance(effort, str) or effort not in efforts:
            missing.append("effort")
        if not tier(field(fields, "model_fallback", "fallback_model"), "sonnet"):
            missing.append("model_fallback")
        if field(fields, "effort_fallback", "fallback_effort") not in efforts:
            missing.append("effort_fallback")
        if missing:
            report(path.stem, " ".join(missing))
        else:
            compliant += 1
            if not meta:
                print(f"  ✓ {path.stem}", file=sys.stderr)

status = int(bool(drift))
if meta:
    result = json.loads("{" + meta + "}")
    result["drift"] = drift
    result["summary"] = {"compliant": compliant, "non_compliant": len(drift), "exit": status}
    print(json.dumps(result, separators=(",", ":")))
else:
    print(f"SUMMARY: {compliant} compliant · {len(drift)} non-compliant", file=sys.stderr)
sys.exit(status)
PY
