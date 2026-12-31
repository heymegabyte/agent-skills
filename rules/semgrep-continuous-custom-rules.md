---
pack: "core"
name: "semgrep-continuous-custom-rules"
priority: 3
triggers: ["Semgrep rule", "Semgrep rules", "Semgrep scan", "run Semgrep", "custom Semgrep"]
---

# Semgrep — Continuous Custom Rules + the Bug→Rule Loop

Semgrep is the estate SAST tool. Run it continuously while developing, author custom rules per project AND per system, and turn every bug you fix into a rule so the class can never recur silently. This is a SAST specialization of `[[determinism-ratchet]]`. Cross-links: `[[lint-doctrine]]` · `[[drift-detection]]` · `[[verification-loop]]` · `[[audit-arc-maturity-ladder]]` · `[[tool-design-as-api]]` · `[[ai-agent-security]]`.

## The bug→rule loop (standing directive)

- Whenever you find or fix a bug that a Semgrep rule COULD have caught, write that rule the SAME turn. A fixed bug with no rule is a bug that will return.
- Each new rule ships with a known-bad fixture it catches AND a known-good control it must pass — a rule that can't fail on the real bug is worthless (`[[audit-arc-maturity-ladder]]`).
- This is noted in the system prompt (`~/.claude/CLAUDE.md`) as a permanent reflex, not a one-off.

## Run continuously, not once

- Wire Semgrep into lefthook pre-commit and the project's local/independent verification gate — never GitHub Actions by default (`[[github-actions-manual-only]]`).
- Local dev loop: `semgrep --config .semgrep/ --error` on changed files; full scan `semgrep scan --config .semgrep/ --error` before push.
- Block on `ERROR` severity; surface `WARNING` as advisory. Promote an advisory rule to blocking only after it is stable per `[[audit-arc-maturity-ladder]]`.

## Custom rules per project AND per system

- Project-specific rules live in the project at `.semgrep/*.yaml` — encode that project's domain invariants, forbidden patterns, and prior bugs.
- System/estate-wide rules (reusable across repos) live in the shared layer: author them in `theme.tools` (shipped to consumers) or as a documented ruleset in `agent-skills`; never copy the same rule into many repos.
- Each rule: narrow pattern, a clear `message` naming the fix, correct `languages`, a `metadata.references` link to the originating bug/incident.

## What to encode

- Our recurring classes: unvalidated boundary input (pair with `[[zod-everywhere]]`), secrets in source/logs (`[[secret-hygiene]]`), missing tenant/ownership checks, `route` without flag guard, AI/tool output consumed without a schema, raw `any`/`@ts-ignore`, SSRF-unsafe fetch, forced success codes — mirror `[[drift-detection]]` signals as executable rules where a pattern exists.
- Prefer a Semgrep rule over a prose reminder whenever the defect is pattern-detectable (`[[determinism-ratchet]]` ladder: test/validator/hook > rule > prose).

## Verify

- Run each new rule against its bad fixture (must fire) and good control (must stay silent) before committing.
- Confirm the rule actually runs in the project's gate — a `.semgrep/` file that no command loads provides zero protection.
