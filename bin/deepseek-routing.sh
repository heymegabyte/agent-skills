#!/usr/bin/env bash
#
# deepseek-routing.sh — DeepSeek cost controls for heymegabyte/agent-skills#6.
#
# Sub-features 1 and 2 of the issue, for the OpenCode rail
# (rules/model-routing.md § OpenCode harness — direct DeepSeek):
#
#   agent-coverage          audit agents/*.md frontmatter against the target
#                           routing table (pro / flash / frontier) and report drift
#   resolve <agent>         print the DeepSeek model ID that an
#                           agent file resolves to on the DeepSeek rail
#   warm                    send ONE no-op warmup request so the provider caches
#                           the request prefix before the first real prompt
#   run -a <agent> [args…]  warm (lazily) then exec opencode with the agent's
#                           model + the effort escalator's --variant
#   warm-stamp / warm-reset inspect / clear the per-key warm stamp
#
# Why aliases: rules/model-routing.md § Provider portability forbids hardcoding
# provider IDs in agent frontmatter. The DeepSeek mapping lives HERE, in one
# table, so a tier change never touches individual agent files:
#   opus    -> deepseek-v4-pro       (architect, security-reviewer, completeness-checker)
#   sonnet  -> deepseek-flash        (test-writer, code-simplifier, content-writer …)
#   haiku   -> deepseek-flash
#
# Warmup contract (issue #6 § 2): one request with a minimal max_tokens payload.
# Prompt caches are keyed by request prefix; a warm request only helps the NEXT
# request if it shares that prefix. The runner uses agent frontmatter as a
# candidate prefix. A local success stamp only throttles repeat attempts.
# Actual hit rates and savings require separate measurements.
#
# Invariants:
#   - NEVER prints, logs, or echoes DEEPSEEK_API_KEY (only presence checks).
#   - Warmup defaults to api.deepseek.com. A base override changes that destination.
#   - Warm failure is non-fatal for `run` (warn on stderr, continue).
#   - All temps under ${TMPDIR:-/tmp}; no secrets written to disk.
#
# Exit codes:
#   0   ok
#   1   drift found (agent-coverage) or warm failed (warm)
#   2   usage / bad config
#   3   Python 3 or PyYAML missing for profile routing
#   4   DEEPSEEK_API_KEY unavailable (explicit warm)
#   127 opencode not found on PATH (run)

set -uo pipefail

SKILLS_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)" || exit 2
cd "$SKILLS_ROOT" || exit 2

API_BASE="${DEEPSEEK_API_BASE:-https://api.deepseek.com}"
WARM_MAX_TOKENS="${DEEPSEEK_WARM_MAX_TOKENS:-1}"
WARM_TTL_SECONDS="${DEEPSEEK_WARM_TTL:-1800}"
STAMP_DIR="${DEEPSEEK_WARM_STAMP_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/agent-skills}"
ESCALATOR="$SKILLS_ROOT/bin/effort-escalator.py"

# Target routing table from issue #6. Keep in sync with rules/model-routing.md
# § OpenCode harness routing. Free-text list = agents that MUST resolve to it.
TARGET_AGENTS_PRO="architect security-reviewer completeness-checker"
TARGET_AGENTS_FLASH="test-writer code-simplifier changelog-generator content-writer"

usage() {
  sed -n '3,44p' "$SKILLS_ROOT/bin/deepseek-routing.sh" | sed 's/^# \{0,1\}//' >&2
  exit 2
}

# Read each local profile once with the same YAML loader as the catalog.
agentProfiles() {
  if ! command -v python3 >/dev/null 2>&1; then
    printf 'deepseek-routing: Python 3 and PyYAML are required\n' >&2
    return 3
  fi
  python3 -B - "$TARGET_AGENTS_PRO" "$TARGET_AGENTS_FLASH" "$@" <<'PY'
import json
import sys
from pathlib import Path

sys.path[0] = str(Path("bin/lib").resolve())
try:
    from agent_metadata import read_profile
except (ImportError, SystemExit):
    sys.exit(3)

pro, flash, operation, value = sys.argv[1:]
agents = Path("agents")
aliases = ("opus", "sonnet", "haiku")
# npm omits the sibling symlinks listed in _router.md.
canonical = {
    "full-stack-engineer": "fullstack-engineer",
    "hr-director": "hr",
    "meta-orchestrator": "ceo",
    "test-writer": "qa-verification",
    "theme.tools-designer": "theme-tools-designer",
    "ui-ux-designer": "theme-tools-designer",
}


frontier = set()


def tier(path):
    try:
        if path.is_symlink() and path.stem in canonical and path.readlink() != Path(canonical[path.stem] + ".md"):
            return "<invalid>"
        profile = read_profile(path)
        names = (path.stem, path.resolve(strict=True).stem, profile.get("name"))
        if any(isinstance(name, str) and name.strip().casefold() == "visual-qa" for name in names):
            frontier.add(path.stem)
        model = profile.get("model")
    except (OSError, ValueError):
        return "<invalid>"
    return model if isinstance(model, str) and model else "<invalid>"


if operation == "resolve":
    if not value or "/" in value or "\\" in value:
        sys.exit(2)
    path = agents / (value + ".md")
    if value in canonical and not path.is_symlink() and not path.exists():
        path = agents / (canonical[value] + ".md")
    model = tier(path)
    if path.stem in frontier:
        print("deepseek-routing: visual review requires an approved vision provider", file=sys.stderr)
        sys.exit(2)
    if model not in aliases:
        print(f"deepseek-routing: missing or invalid profile for {value}", file=sys.stderr)
        sys.exit(2)
    print(model)
    sys.exit(0)

profiles = {p.stem: tier(p) for p in sorted(agents.glob("*.md")) if not p.name.startswith(".")}


def bucket(names, accepted):
    routed = {name: profiles.get(name, profiles.get(canonical.get(name))) for name in names}
    missing = "".join(f"{name} " for name, model in routed.items() if model is None)
    wrong = "".join(f"{name}:{model} " for name, model in routed.items()
                    if model is not None and model not in accepted)
    return dict(want="|".join(accepted), missing=missing, wrong=wrong)


groups = {"pro": bucket(pro.split(), aliases[:1]), "flash": bucket(flash.split(), aliases[1:])}
groups["frontier"] = bucket(["visual-qa"], aliases)
total = len(profiles)
share = sum(model in aliases[1:] and name not in frontier for name, model in profiles.items())
targets = set(pro.split() + flash.split())
for key, names in (("pro", pro), ("flash", flash)):
    for name in names.split():
        if name in frontier:
            groups[key]["wrong"] += f"{name}:frontier "
targets.add("visual-qa")
invalid = [name for name, model in profiles.items() if name not in targets and model not in aliases]
drift = bool(invalid) or any(group["missing"] or group["wrong"] for group in groups.values())
if value == "--json":
    report = dict(groups, flash_share=dict(agents=share, total=total), drift=drift)
    if invalid:
        report["invalid"] = invalid
    print(json.dumps(report, separators=(",", ":")))
else:
    print("▸ DeepSeek agent routing — target table from issue #6")
    print("  frontier only: visual-qa")
    print(f"  pro (opus): {pro}")
    print(f"  flash  (sonnet|haiku): {flash}")
    for key, label in [("missing", "missing agent files"), ("wrong", "wrong tier")]:
        for name, group in groups.items():
            if group[key]:
                print(f"  ✗ {label} ({name}): {group[key]}")
    if invalid:
        print("  ✗ invalid profiles: " + ", ".join(invalid))
    print(f"  · flash-tier agents: {share}/{total} ({share / total if total else 0:.0%})")
    print("✗ routing drift — fix agents/*.md frontmatter or the target table"
          if drift else "✓ routing table matches agents/*.md")
sys.exit(int(drift))
PY
}

cmd_agent_coverage() {
  if [ "$#" -gt 1 ] || { [ "$#" -eq 1 ] && [ "$1" != "--json" ]; }; then usage; fi
  agentProfiles coverage "${1:-}"
}

cmd_resolve() {
  [ "$#" -eq 1 ] && [ -n "$1" ] || usage
  local tier
  tier=$(agentProfiles resolve "$1") || return "$?"
  case "$tier" in
    opus) printf 'deepseek-v4-pro\n' ;;
    sonnet | haiku) printf 'deepseek-flash\n' ;;
    *) return 2 ;;
  esac
}

# prefix_hash <string> — stable short hash without leaking the bytes
prefix_hash() {
  if command -v sha256sum >/dev/null 2>&1; then
    printf '%s' "$1" | sha256sum | cut -c1-16
  else
    printf '%s' "$1" | shasum -a 256 | cut -c1-16
  fi
}

warm_stamp_file() {
  printf '%s/warm-%s.stamp\n' "$STAMP_DIR" "$1"
}

cmd_warm_stamp() {
  local key="${1:-}"
  [ -n "$key" ] || usage
  local f ts now
  [[ $key =~ ^[a-f0-9]{16}$ ]] || return 2
  f=$(warm_stamp_file "$key")
  now=$(date +%s) || return 1
  if [ -f "$f" ] && [ ! -L "$f" ] && ts=$(cat "$f") \
    && [[ $ts =~ ^[1-9][0-9]{0,11}$ && $WARM_TTL_SECONDS =~ ^[1-9][0-9]{0,11}$ ]] \
    && ((ts <= now && now - ts < WARM_TTL_SECONDS)); then
    printf 'fresh\n'
  else
    printf 'stale\n'
  fi
}

cmd_warm_reset() {
  rm -f "$STAMP_DIR"/warm-*.stamp
}

# cmd_warm <model> <prefix-text> [--json]
cmd_warm() {
  local model="${1:-}"
  local prefix="${2:-}"
  local json=0
  [ "${3:-}" = "--json" ] && json=1
  [ -n "$model" ] || usage

  if [ -z "${DEEPSEEK_API_KEY:-}" ]; then
    printf 'deepseek-routing: DEEPSEEK_API_KEY not set in env\n' >&2
    return 4
  fi

  local key started ended bodies payload status elapsed ms stamp pending
  local prompt_tokens=0 cache_hit_tokens=0 ok=false counts
  [[ $WARM_MAX_TOKENS =~ ^[1-9][0-9]{0,6}$ ]] || return 2
  [[ $DEEPSEEK_API_KEY =~ ^[[:graph:]]+$ ]] || return 2
  model=${model#deepseek/}
  key=$(prefix_hash "$API_BASE|$model|$prefix") || return 1
  stamp=$(warm_stamp_file "$key")
  mkdir -p "$STAMP_DIR" || return 1
  payload=$(
    python3 - "$model" "$prefix" "$WARM_MAX_TOKENS" <<'PY'
import json, sys
model, prefix, max_tokens = sys.argv[1], sys.argv[2], int(sys.argv[3])
messages = []
if prefix.strip():
    messages.append({"role": "system", "content": prefix})
messages.append({"role": "user", "content": "warm"})
print(json.dumps({"model": model, "messages": messages, "max_tokens": max_tokens,
                  "stream": False, "temperature": 0}))
PY
  ) || return 2
  started=$(date +%s) || return 1
  bodies=$(mktemp "${TMPDIR:-/tmp}/ds-warm.XXXXXX") || return 1
  status=$(printf 'Authorization: Bearer %s\n' "$DEEPSEEK_API_KEY" | curl -q -sS -o "$bodies" -w '%{http_code}' -m 20 \
    -X POST "$API_BASE/v1/chat/completions" -H @- -H 'Content-Type: application/json' \
    --data-binary "$payload" 2>/dev/null) || status="000"
  ended=$(date +%s) || ended=$started
  if [ "$status" = "200" ] && counts=$(
    python3 - "$bodies" <<'PY'
import json, sys
try:
    with open(sys.argv[1], encoding="utf-8") as body:
        d = json.load(body)
    if not isinstance(d, dict) or "error" in d or not isinstance(d["choices"], list):
        sys.exit(1)
    choice, = d["choices"]
    if choice["finish_reason"] not in ("stop", "length") or choice["message"]["role"] != "assistant":
        sys.exit(1)
    u = d["usage"]
    total, hit = u["prompt_tokens"], u["prompt_cache_hit_tokens"]
    miss = u.get("prompt_cache_miss_tokens", total - hit)
    if not all(type(n) is int and 0 <= n <= 2**31 - 1 for n in (total, hit, miss)):
        sys.exit(1)
    if not total or hit + miss != total:
        sys.exit(1)
    print(total, hit)
except (OSError, KeyError, ValueError, TypeError, RecursionError):
    sys.exit(1)
PY
  ); then
    read -r prompt_tokens cache_hit_tokens <<<"$counts"
    if pending=$(mktemp "$STAMP_DIR/.warm.XXXXXX"); then
      if printf '%s' "$ended" >"$pending" && [ ! -d "$stamp" ] && mv -f "$pending" "$stamp"; then
        ok=true
      else
        rm -f "$pending"
      fi
    fi
  fi
  rm -f "$bodies"
  elapsed=$((ended - started))
  ms=$((elapsed * 1000))
  if [ "$json" = "1" ]; then
    printf '{"ok":%s,"status":"%s","ms":%d,"prompt_tokens":%d,"cache_hit_tokens":%d,"stamp":"%s"}\n' \
      "$ok" "$status" "$ms" \
      "$prompt_tokens" "$cache_hit_tokens" "$key"
  else
    if $ok; then
      printf '✓ warmed %s in %dms (prompt %d tok, cache-hit %d tok)\n' \
        "$model" "$ms" "$prompt_tokens" "$cache_hit_tokens"
    else
      printf '✗ warm failed: HTTP %s\n' "$status" >&2
    fi
  fi
  $ok || return 1
  return 0
}

# cmd_run — warm lazily, then exec opencode with agent model + effort variant.
cmd_run() {
  local agent="" effort="" passthrough=()
  while [ $# -gt 0 ]; do
    case "$1" in
      --)
        passthrough+=("$@")
        break
        ;;
      --agent=*)
        [ -z "$agent" ] && [ -n "${1#*=}" ] || usage
        agent="${1#*=}"
        shift
        ;;
      -a?*) usage ;;
      -a | --agent)
        [ -z "$agent" ] && [ -n "${2:-}" ] || usage
        agent="$2"
        shift 2
        ;;
      --effort)
        [ -n "${2:-}" ] || usage
        effort="$2"
        shift 2
        ;;
      *)
        passthrough+=("$1")
        shift
        ;;
    esac
  done

  local model_id="deepseek/deepseek-chat"
  if [ -n "$agent" ]; then
    model_id=$(cmd_resolve "$agent") || return "$?"
    model_id="deepseek/$model_id"
  fi

  # Effort: explicit > escalator over the joined passthrough prompt > default.
  if [ -z "$effort" ] && [ -f "$ESCALATOR" ] && [ "${#passthrough[@]}" -gt 0 ]; then
    if ! command -v python3 >/dev/null 2>&1; then
      printf 'deepseek-routing: python3 missing — skipping effort escalator\n' >&2
    else
      effort=$(python3 "$ESCALATOR" classify "${passthrough[*]}" 2>/dev/null || true)
    fi
  fi
  effort="${effort:-medium}"

  # Lazy warm: only when the cache entry is stale for this agent prefix.
  local prefix=""
  [ -n "$agent" ] && prefix=$(sed -n '/^---$/,/^---$/p' "agents/$agent.md" 2>/dev/null)
  local key stale
  key=$(prefix_hash "$API_BASE|${model_id#deepseek/}|$prefix")
  stale=$(cmd_warm_stamp "$key")
  if [ "$stale" = "stale" ] && [ -n "${DEEPSEEK_API_KEY:-}" ]; then
    cmd_warm "$model_id" "$prefix" >/dev/null 2>&1 \
      || printf 'deepseek-routing: warm skipped (request failed; continuing)\n' >&2
  fi

  if ! OPENCODE_BIN="$(command -v opencode 2>/dev/null)"; then
    printf 'deepseek-routing: opencode not found on PATH\n' >&2
    return 127
  fi

  printf '▸ %s · effort=%s%s\n' "$model_id" "$effort" "${agent:+ · agent=$agent}" >&2
  exec "$OPENCODE_BIN" run -m "$model_id" --variant "$effort" "${passthrough[@]}"
}

main() {
  local cmd="${1:-}"
  [ $# -gt 0 ] && shift
  case "$cmd" in
    agent-coverage) cmd_agent_coverage "$@" ;;
    resolve) cmd_resolve "$@" ;;
    warm) cmd_warm "$@" ;;
    run) cmd_run "$@" ;;
    warm-stamp) cmd_warm_stamp "$@" ;;
    warm-reset) cmd_warm_reset "$@" ;;
    *) usage ;;
  esac
}

main "$@"
