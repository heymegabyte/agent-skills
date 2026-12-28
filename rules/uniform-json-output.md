---
last_reviewed: 2026-06-29
superseded_by: null
name: "uniform-json-output"
priority: 3
pack: "core"
triggers:
  - "json output"
  - "machine-readable"
  - "ci dashboard"
---

# Uniform JSON Output

Use a top-level object containing `meta`, named payload arrays and an optional `summary` for every new `--json` helper.

## The contract

**Required `meta` block (3-tuple minimum)**

- **`repo`** — absolute path to the repo being audited/reported on.
- **`generated_at`** — ISO 8601 UTC (`date -u +%Y-%m-%dT%H:%M:%SZ`).
- **`git_sha`** — short commit SHA (`git rev-parse --short HEAD`), or `"unknown"`.

**Optional `meta` fields**

- **`filter`** — input args that shaped this output.
- **`skills_root`** — agentskills absolute path for script resolution.
- **`project`** — when distinct from `repo`.

Use arrays of objects for named payloads such as `entries`, `checks` and `proposals`, including single-item results.

Include `pass`, `fail`, `skip` and `exit` in gate summaries. Session recap exposes `total` alongside `entries`.

## Canonical examples

See `reference/uniform-json-output.md` § Canonical examples for the full `security-supply-chain.sh` (`checks` + `summary`) and `session-recap.sh` (`entries` + `total`) envelopes.

## Rules

- **Human report → stderr**, JSON → stdout. Composable: `... --json | jq ...`.
- Capture stdout once and check the producer exit before parsing. Validate the envelope and reconcile the reported exit with the actual exit. A parser can succeed on a failed command.
- **No bare strings in payload arrays** — always wrap in `{}` so future fields don't break consumers.
- **Use snake_case for keys** consistent with `bin/`'s shell convention.
- Use a JSON encoder or the shared shell escape function for quotes, backslashes and control characters.

## Anti-patterns

- Keep diagnostics on stderr. Merging the streams can corrupt JSON and hide a failing producer behind a successful filter.
- Mixing JSON and human output on stdout. Stderr is for the human; stdout is for the machine.
- Inconsistent meta keys across helpers (e.g., `created_at` vs `generated_at`). Use `generated_at`.
- Missing `--json` flag on a helper that prints structured output.

## Composed envelopes (since pass-69)

When one helper orchestrates others, aggregate sub-envelopes into an `info[]` array. Each entry embeds the sub-script's full envelope as its `payload`. See `reference/uniform-json-output.md` § Composed envelope shape for the full JSON.

### Rules for composed envelopes

- **Preserve valid output.** Validate the UTF-8 JSON object, metadata, payload and integer exit field before embedding. Use `null` for unusable evidence.
- **Check both exits.** For lint advisories, compare process and summary exits with the reported rows. Use `clean` for verified zero and `drift` for matching findings and exit 1. Report malformed, contradictory or unexpected outcomes as `fail`.
- **Count skips separately.** An explicit Semgrep skip with zero exits, no findings and no contradictory count adds one to `summary.info_skip`.
- **Count affected sections.** Include both `drift` and `fail` in `summary.info_drift`. Advisory outcomes leave the blocking exit unchanged.
- **No nesting beyond depth 2** — orchestrator → sub-scripts. Sub-scripts don't re-orchestrate.

### `jq` recipes for composed envelopes

See `reference/uniform-json-output.md` § jq recipes for drift-check, drill-into-payload, and flatten one-liners.

## Shared library

`bin/lib/emit-json.sh` (since pass-38) — source in every new helper; drops ~12 lines of boilerplate to 3 (`. emit-json.sh` → `emit_meta_block` → `printf`). See `reference/uniform-json-output.md` § emit-json.sh usage for the snippet.

Exposed helpers: `json_escape` · `emit_iso_ts` · `emit_git_sha [project-dir]` · `emit_meta_block <repo> <ts> <sha> [filter]` · `emit_kv_string <key> <value>` · `emit_kv_int <key> <value>`.

3-caller threshold triggered extraction (security-supply-chain, session-recap, lint-auto-improve diverged on same boilerplate). Future helpers source the lib by default — no inline `date -u +...` / `git rev-parse` / escape logic.

## See

- `bin/lib/emit-json.sh` — shared lib (pass-38)
- `bin/security-supply-chain.sh` — first uniform-JSON helper
- `bin/session-recap.sh` — second uniform-JSON helper
- `bin/lint-auto-improve.sh` — third (triggered lib extraction)
- `rules/lint-doctrine.md` § Codified incidents — 3-caller divergence threshold
- `rules/contract-first-ai.md` — same boundary-discipline for AI outputs
- `rules/tool-design-as-api.md` — same API discipline for tool surfaces
