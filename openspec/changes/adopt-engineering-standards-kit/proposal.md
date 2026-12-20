> **Owner:** Claude (lead architect, full hydrated context). Resumable ledger for the estate-wide engineering-standards program seeded by `theme-agent-kit` (PLAYBOOK found in `~/Downloads/theme-agent-kit.zip`, extracted to `~/emdash/repositories/theme-agent-kit`). This change holds the durable scope + evidence ledger and ships the first verified slice; subsequent playbook sections are owned per the reconciliation in `design.md` and advanced one verified slice per cycle.

## Why

Brian's standing `/goal` (2026-12-19) adopts the `theme-agent-kit` PLAYBOOK as the authoritative engineering-standards program across `agent-skills`, `theme.tools`, and every authorized HeyMegabyte repo/site/CEO/worker. The PLAYBOOK is a *design for implementation* — it ships tested artifacts but no live changes against our repos. The kit explicitly flags Semgrep as unavailable at prep time ("engine-level rule validation and fixture results remain unverified"), so the first obligation is to validate its starter checks against a real Semgrep and give them a canonical home — the goal's explicit "start with" trio: unstable JSX keys, unvalidated JSON into render adapters, masked Bash test failures.

## What Changes

- **Canonical Semgrep location (NEW — no prior owner):** `semgrep-rules/theme-tools/` with the 3 kit starter rules + `ruleid:`/`ok:` fixtures + a CI-safe `verify.sh`. Engine-validated 3/3 (Semgrep 1.165.0). WARNING-level, advisory first (audit-arc maturity ladder). Linked from `rules/lint-doctrine.md`.
- **Durable evidence ledger** (`ledger.json`, `evidence.example.json` shape): revision, owner, per-section scope counts, check commands+exit codes, artifacts, blockers, next action — resumable across cycles/sessions.
- **OpenSpec reconciliation (design.md):** maps each PLAYBOOK section to its owning change — existing (`route-typed-engineering-workflow`, `verify-lint-*`, `pin-node-in-isolated-lint-hooks`, `verify-theme-tools-adapter`, `require-theme-tools-library-consumption`, `align-fleet-generated-engineering-prompts`) or NEW — so no duplicate umbrella change is created.
- **Kit retained** at `~/emdash/repositories/theme-agent-kit` (PLAYBOOK + `ideas.jsonl` 5,000 proposals + `query.mjs`) as the on-demand reference; kept out of system prompts and production bundles (PLAYBOOK §8).

## Capabilities

- `engineering-standards` — the estate has a canonical, engine-validated Semgrep starter policy for the three named defect classes, plus a resumable ledger that reconciles the whole PLAYBOOK program.

## Impact

`agent-skills` (plugin-dir canonical copy, `main` in sync): new `semgrep-rules/theme-tools/`, new OpenSpec change, `rules/lint-doctrine.md` link. No existing gate changed (advisory). Subsequent slices (Knip/jscpd baselines, per-checkout browser MCP, json-render path, fast-check, route parity) are tracked in `tasks.md` + `ledger.json` and advanced per cycle.

**Architect Role:** assigned (lead Claude, direct authoring — not delegated to opencode per the frontier-architect contract).
