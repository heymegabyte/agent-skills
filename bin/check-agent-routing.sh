#!/usr/bin/env bash
# Compare agent routing lists against leading YAML metadata, including tracked agent aliases.
# Usage: bash bin/check-agent-routing.sh [--json]
# Requires Python 3 and PyYAML, shared with the profile reader.

set -euo pipefail

JSON=0
for arg in "$@"; do
  case "$arg" in
    --json) JSON=1 ;;
    *)
      printf 'Usage: bash bin/check-agent-routing.sh [--json]\n' >&2
      exit 2
      ;;
  esac
done

SKILLS_ROOT="$(CDPATH='' cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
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
tiers = ("Opus", "Sonnet", "Haiku")
profiles = {tier: set() for tier in tiers}
claimed = {tier: set() for tier in tiers}
drift = []
failed = set()


def report(kind, agent, tier=None):
    drift.append({"tier": tier, "agent": agent, "kind": kind})
    failed.update(tiers if tier is None else [tier])
    if not meta:
        print(f"  ✗ {tier or 'Inventory'} — {kind}: {agent}", file=sys.stderr)


def read_agents():
    directory = Path("agents")
    try:
        if directory.is_symlink():
            raise ValueError
        paths = sorted(path for path in directory.iterdir() if path.suffix == ".md")
        if not paths:
            raise ValueError
    except (OSError, ValueError):
        report("invalid_inventory", "agents")
        return
    for path in paths:
        try:
            model = read_profile(path).get("model")
            for tier in tiers:
                name = tier.lower()
                if isinstance(model, str) and re.fullmatch(
                    rf"(?:{name}|claude-{name}-[0-9]+(?:-[0-9]+)*)(?:\[1m\])?", model
                ):
                    profiles[tier].add(path.stem)
                    break
            else:
                report("invalid_profile", path.stem)
        except (ValueError, OSError):
            report("invalid_profile", path.stem)


def active_lines(text):
    fence = None
    comment = False
    for line in text.splitlines():
        if fence:
            if fence.fullmatch(line):
                fence = None
            continue
        if comment or re.match(r" {0,3}<!--", line):
            comment = "-->" not in line
            continue
        opening = re.match(r" {0,3}(`{3,}|~{3,})", line)
        if opening:
            marker = opening[1]
            fence = re.compile(r" {0,3}" + marker + marker[0] + r"*\s*")
        else:
            yield re.sub(r"^ {0,3}", "", line.rstrip())


def restore_archive_aliases():
    root = Path.cwd()
    if root.name != "package" and root.parts[-3:] != ("node_modules", "@heymegabyte", "agent-skills"):
        return
    if any((root / name).exists() for name in (".git", "tests", "openspec", "package-lock.json")):
        return
    try:
        npm = json.loads(Path("package.json").read_text(encoding="utf-8"))
        jsr = json.loads(Path("jsr.json").read_text(encoding="utf-8"))
        if (npm["name"] != "@heymegabyte/agent-skills" or not npm["version"]
                or any(npm[key] != jsr[key] for key in ("name", "version"))):
            raise ValueError
        excluded = jsr["publish"]["exclude"]
        router = Path("_router.md").read_text(encoding="utf-8")
        aliases = {}
        active = False
        for line in active_lines(router):
            if re.match(r"^#{1,2}(?:\s|$)", line):
                active = line == "## Agent Library"
            elif active and re.fullmatch(r"- `[\w.-]+` \(`[\w.-]+`(?:, `[\w.-]+`)*\)", line):
                target, *names = re.findall(r"`([\w.-]+)`", line)
                for name in names:
                    if name in aliases:
                        raise ValueError
                    aliases[name] = target
        if not aliases or not isinstance(excluded, list) or sorted(excluded) != sorted(
            f"agents/{alias}.md" for alias in aliases
        ):
            raise ValueError
    except (KeyError, OSError, TypeError, ValueError):
        report("invalid_archive", "alias metadata")
        return
    for alias, target in aliases.items():
        canonical = Path("agents") / (target + ".md")
        tier = next((key for key in tiers if target in profiles[key]), None)
        if (not tier or target in aliases or canonical.is_symlink()
                or any(alias in names for names in profiles.values())):
            report("invalid_alias", alias)
        else:
            profiles[tier].add(alias)


def read_rules():
    source = Path("rules/model-routing.md")
    try:
        text = source.read_text(encoding="utf-8-sig")
    except (OSError, ValueError):
        report("invalid_rule", str(source))
        return
    active = False
    sections = 0
    seen = set()
    for line in active_lines(text):
        if re.match(r"^#{1,2}(?:\s|$)", line):
            active = line == "## Agent routing"
            sections += int(active)
        elif active and re.match(r"[-*+]\s+\*\*", line):
            claim = re.fullmatch(r"- \*\*(\w+)\*\* — (.+?)(?: \([^()]*\))?", line)
            if not claim or claim[1] not in tiers:
                report("invalid_rule", line)
                continue
            tier = claim[1]
            names = [item.strip() for item in claim[2].split(",")]
            if tier in seen or "" in names or len(names) != len(set(names)):
                report("invalid_rule", line, tier)
            seen.add(tier)
            claimed[tier].update(names)
    if sections != 1:
        report("invalid_section", str(source))
    for tier in tiers:
        if tier not in seen:
            report("missing_tier", str(source), tier)


read_agents()
restore_archive_aliases()
read_rules()
for tier in tiers:
    for agent in sorted(profiles[tier] - claimed[tier]):
        report("missing_from_rule", agent, tier)
    for agent in sorted(claimed[tier] - profiles[tier]):
        report("missing_from_agents", agent, tier)
    if not meta and tier not in failed:
        print(f"  ✓ {tier} tier — rule + agents in sync ({len(profiles[tier])} agents)", file=sys.stderr)

status = int(bool(drift))
if meta:
    result = json.loads("{" + meta + "}")
    result["drift"] = drift
    result["summary"] = {"clean": len(tiers) - len(failed), "drifted": len(failed), "exit": status}
    print(json.dumps(result, separators=(",", ":")))
else:
    print("✗ agent-routing drift detected" if status else "✓ all 3 tiers in sync", file=sys.stderr)
sys.exit(status)
PY
