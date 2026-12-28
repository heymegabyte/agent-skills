# Uniform JSON Output — reference examples

See `rules/uniform-json-output.md` for the shared contract. These small examples illustrate shape and counting with synthetic values.

## Canonical examples

### `bin/security-supply-chain.sh --json`

This older helper identifies the target with `project` and also reports `skills_root`. It retains `timestamp` alongside `generated_at`.

```json
{
  "meta": {
    "skills_root": "/example/skills",
    "project": "/example/app",
    "timestamp": "2026-06-09T07:03:29Z",
    "generated_at": "2026-06-09T07:03:29Z",
    "git_sha": "e663398"
  },
  "checks": [
    {"name": "sha-pin", "status": "pass", "details": "all action refs SHA-pinned"}
  ],
  "summary": {"pass": 1, "fail": 0, "skip": 0, "exit": 0}
}
```

### `bin/session-recap.sh --json`

```json
{
  "meta": {
    "repo": "/example/skills",
    "generated_at": "2026-06-09T09:03:38Z",
    "git_sha": "5d3753c",
    "filter": "today"
  },
  "entries": [
    {"date": "2026-06-09", "pass_id": "pass-35", "summary": "Update documentation", "body_preview": ["Verified examples."]}
  ],
  "total": 1
}
```

## Composed envelope shape

This excerpt includes one blocking check and three advisories. Invalid evidence gets a null payload. The advisory failure contributes to `info_drift` and leaves the blocking exit at zero.

```json
{
  "meta": {"repo": "/example/skills", "generated_at": "2026-06-09T09:03:38Z", "git_sha": "5d3753c"},
  "gates": [{"name": "validate-skills", "status": "pass", "details": "clean"}],
  "info": [
    {
      "name": "skill-pack-claim",
      "status": "clean",
      "payload": {
        "meta": {"repo": "/example/skills", "generated_at": "2026-06-09T09:03:37Z", "git_sha": "5d3753c"},
        "drift": [],
        "summary": {"total_skills": 1, "total_packs": 1, "drift_count": 0, "exit": 0}
      }
    },
    {"name": "pricing", "status": "fail", "payload": null},
    {
      "name": "semgrep-rules",
      "status": "skip",
      "payload": {
        "meta": {"repo": "/example/skills", "generated_at": "2026-06-09T09:03:38Z", "git_sha": "5d3753c"},
        "drift": [],
        "summary": {"note": "Semgrep unavailable", "skipped": true, "exit": 0}
      }
    }
  ],
  "summary": {"pass": 1, "fail": 0, "skip": 0, "info_drift": 1, "info_skip": 1, "exit": 0}
}
```

A skipped advisory contributes only to `info_skip`. Blocking checks use `skip`. An available verifier that fails counts toward `info_drift`.

## `jq` recipes for composed envelopes

Run from the source checkout. Capture one report for all queries. This Bash example stops on blocking failures and rejects missing or multiple envelopes. Check the reported advisory outcomes separately.

```bash
(
  report=$(bash bin/lint-all.sh --json) || exit "$?"
  jq -es 'length == 1 and (.[0] | .summary.exit == 0 and
    (.summary.info_drift | type == "number") and
    (.gates | type == "array") and (.info | type == "array"))' <<<"$report" >/dev/null || exit 1
  jq '.summary.info_drift, (.info[] | select(.name=="skill-pack-claim") | .payload.drift),
      [.gates[], (.info[] | {name, status})]' <<<"$report"
)
```

Local lint children emit an absolute repo path, a valid UTC second in `YYYY-MM-DDTHH:MM:SSZ` format and a hexadecimal Git ID or `unknown`. Valid syntax cannot establish checkout identity. Verify the expected commit before relying on the evidence.

## `emit-json.sh` usage

```bash
SKILLS_ROOT="$(pwd)"
# shellcheck source=bin/lib/emit-json.sh
. "$SKILLS_ROOT/bin/lib/emit-json.sh"
META_BLOCK=$(emit_meta_block "$PWD" "$(emit_iso_ts)" "$(emit_git_sha)" "default")
printf '{%s,"entries":[],"total":0}\n' "$META_BLOCK"
```
