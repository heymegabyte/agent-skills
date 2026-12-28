---
last_reviewed: 2026-06-29
superseded_by: null
name: "conditional-ci-gates"
priority: 2
pack: "core"
triggers:
  - "ci gate"
  - "github actions"
  - "validate-manifests"
  - "workflow conditional"
  - "ci failure"
  - "bare template"
  - "skip gate"
paths:
  - ".github/workflows/**"
  - "wrangler.toml"
  - "wrangler.jsonc"
  - "scripts/validate-*.mjs"
  - "scripts/validate-*.ts"
  - "tools/evals/**"
---

# Conditional CI Gates

Run checks locally or on an approved independent runner for each applicable revision. Follow the [manual-only Actions policy](github-actions-manual-only.md). Keep every required gate active when a feature is present.

## Decide applicability before execution

- Use declared features, source, migrations and the resolved deployment configuration to establish applicability. Never infer feature absence solely from a missing validation script, tool, credential or test case.
- Record `SKIP` with the reason only when reliable evidence shows an optional feature is absent. Universal gates still run on templates.
- Record `BLOCKED` when applicable evidence or a required input is unavailable. A missing validator, zero required tests, incomplete run or unsatisfied prerequisite prevents release.
- Record `FAIL` on a failed check and preserve its first failure. Record `PASS` only for a completed successful check.

## Gate lifecycle

Capture revision, command, runner, exit status and redacted evidence. Confirm a broken fixture fails. Repeat applicable checks after changes.
Run the selector before every push and deployment. Adding a feature activates its checks immediately. Removing a feature requires confirming its implementation and operational dependencies were removed before skipping the check. If applicability is unclear, resolve it before sign-off.

See the [conditional gate examples](../reference/conditional-ci-gates.md) for email, evaluation, Wrangler, manifest, observability and browser checks.

## Cross-links

- `[[verification-loop]]` — deploy gates that must pass before DONE
- `[[fail-fast-build-fail-soft-prod]]` — build-time failures block deploys; CI is build-time
- `[[drift-detection]]` — orphaned gates (guarding removed features) = drift, fix in-turn
- `[[feature-flags]]` — feature flag CI steps follow the same conditional pattern
