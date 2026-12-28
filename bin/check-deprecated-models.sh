#!/usr/bin/env bash
# check-deprecated-models.sh — flag references to deprecated AI model identifiers
# anywhere in the docs surface. Driven by an inline denylist of deprecated
# names with their deprecation dates + canonical replacements.
#
# Caught pass-71's GPT-4o + DALL-E corpus-wide drift (24 references across
# 14 files). Future deprecations (next OpenAI / Anthropic / Google retirement)
# get one new denylist entry; the audit surface stays current.
#
# Usage:
#   bash ~/.agentskills/bin/check-deprecated-models.sh [--json]
#
# --json: uniform envelope per rules/uniform-json-output.md (10th caller of
#         bin/lib/emit-json.sh).
#
# Exit 0 for clean scans, 1 for findings, 2 for invalid or incomplete scans.

set -uo pipefail

JSON=0
for arg in "$@"; do
  case "$arg" in
    --json) JSON=1 ;;
    *) exit 2 ;;
  esac
done

unset CDPATH
SKILLS_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)" || exit 2
cd "$SKILLS_ROOT" || exit 2

# shellcheck source=lib/emit-json.sh
. "$SKILLS_ROOT/bin/lib/emit-json.sh" || exit 2

# Sources: https://developers.openai.com/api/docs/deprecations/ and https://platform.claude.com/docs/en/about-claude/model-deprecations
# Denylist: pattern | deprecation_date | replacement_note
# Pattern is grep -E. Keep replacements semantic (don't pin specific new names).
DENYLIST=(
  "GPT-4o|2026-10-14|supported image-input text model for review"
  "DALL-E|2025-11-14|supported image generation model"
  "DALL·E|2025-11-14|supported image generation model"
  "dall-e-2\b|2025-11-14|gpt-image-2"
  "dall-e-3\b|2025-11-14|supported image generation model"
  "claude-3-opus|2025-06-30|claude-opus-4-8"
  "claude-3-haiku|2026-02-19|claude-haiku-4-5"
  "claude-3-5-haiku|2025-12-19|claude-haiku-4-5"
  "claude-haiku-3-5|2025-12-19|claude-haiku-4-5"
)

TOTAL_HITS=0
ENTRIES_JSON=()

[ "$JSON" = "0" ] && printf '▸ Scanning docs surface for deprecated AI model identifiers...\n' >&2

shopt -s nullglob
docs=(rules/*.md agents/*.md commands/*.md scripts/*.sh)
for doc in [0-9][0-9]-*/*.md; do
  docs+=("$doc")
done
for guide in CONVENTIONS.md SKILL_PROFILES.md README.md; do
  if [[ -e $guide || -L $guide ]]; then
    docs+=("$guide")
  fi
done
if ((${#docs[@]} == 0)); then
  printf 'No documents to scan\n' >&2
  exit 2
fi
for doc in "${docs[@]}"; do
  if [[ ! -f $doc || ! -r $doc || $doc == *:* || $doc == *$'\n'* ]]; then
    printf 'Unsupported or unreadable scan input: %q\n' "$doc" >&2
    exit 2
  fi
done

for entry in "${DENYLIST[@]}"; do
  IFS='|' read -r pattern dep_date replacement <<<"$entry" || exit 2
  search="$pattern"
  if [ "$pattern" = "GPT-4o" ]; then
    # Treat mini, audio and realtime as independently versioned models.
    search='(^|[^[:alnum:]_-])[Gg][Pp][Tt]-4[Oo](-2024-(08-06|11-20))?([^[:alnum:]_-]|$)'
  fi
  # grep returns 1 for no matches. Never convert read or regex errors to success.
  matches=$(grep -anHE "$search" "${docs[@]}") || {
    if [[ $? != 1 ]]; then
      printf 'Model search failed for %s\n' "$pattern" >&2
      exit 2
    fi
  }
  # Apply historical exclusions only to content, never to the filename.
  filtered=$(awk '
    {
      original = $0
      sub(/^[^:]+:[0-9]+:/, "")
      text = tolower($0)
      if (text ~ /retired|deprecat|removed.*api|sunset|replaced.*by|legacy|formerly|previous(ly)?|migrat(e|ed|ion)/) next
      if (text ~ /midjourney|ideogram|stable diffusion|sora|flux/) next
      if (text ~ /substring substitution|sed pattern|`s\/[a-z][^`]*\/[^`]*\/g`|codified-pattern|historical|learned the hard way|chapel candles|read as fabrication/) next
      if ($0 ~ /^# |^- `[^ `]+`$/) next
      print original
    }
  ' <<<"$matches") || exit 2
  hits=()
  while IFS= read -r line; do
    [ -n "$line" ] && hits+=("$line")
  done <<<"$filtered"

  count=${#hits[@]}
  TOTAL_HITS=$((TOTAL_HITS + count))

  if [ "$count" -gt 0 ]; then
    [ "$JSON" = "0" ] && printf '  ✗ %-20s (deprecated %s) — %d hits → replace with: %s\n' \
      "$pattern" "$dep_date" "$count" "$replacement" >&2
    for h in "${hits[@]}"; do
      loc="${h%%:*}"
      rest_h="${h#*:}"
      line_no="${rest_h%%:*}"
      [ "$JSON" = "0" ] && printf '      %s:%s\n' "$loc" "$line_no" >&2
      ENTRIES_JSON+=("$(printf '{"pattern":"%s","location":"%s:%s","deprecation_date":"%s","replacement":"%s"}' \
        "$(json_escape "$pattern")" \
        "$(json_escape "$loc")" \
        "$line_no" \
        "$(json_escape "$dep_date")" \
        "$(json_escape "$replacement")")")
    done
  else
    [ "$JSON" = "0" ] && printf '  ✓ %-20s (deprecated %s) — 0 hits\n' "$pattern" "$dep_date" >&2
  fi
done

EXIT=0
[ "$TOTAL_HITS" -gt 0 ] && EXIT=1

if [ "$JSON" = "0" ]; then
  printf '\n━━━ SUMMARY: %d total hits across %d denylist entries\n' "$TOTAL_HITS" "${#DENYLIST[@]}" >&2
  if [ "$EXIT" = "1" ]; then
    printf '✗ deprecated model identifiers found — migrate per replacements above\n' >&2
  else
    printf '✓ no matching deprecated identifiers in scanned lines\n' >&2
  fi
fi

if [ "$JSON" = "1" ]; then
  META_TS=$(emit_iso_ts) || exit 2
  META_GIT_SHA=$(emit_git_sha "$SKILLS_ROOT") || exit 2
  META_BLOCK=$(emit_meta_block "$SKILLS_ROOT" "$META_TS" "$META_GIT_SHA" "default") || exit 2
  printf '{%s,"hits":[' "$META_BLOCK"
  for i in "${!ENTRIES_JSON[@]}"; do
    [ "$i" -gt 0 ] && printf ','
    printf '%s' "${ENTRIES_JSON[$i]}"
  done
  printf '],"summary":{"total_hits":%d,"denylist_entries":%d,"exit":%d}}\n' \
    "$TOTAL_HITS" "${#DENYLIST[@]}" "$EXIT"
fi

exit "$EXIT"
