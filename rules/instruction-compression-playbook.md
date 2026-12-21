---
last_reviewed: 2026-12-21
superseded_by: null
name: "instruction-compression-playbook"
priority: 2
pack: "core"
triggers:
  - "compress"
  - "optimize file"
  - "shorten rule"
  - "token budget"
  - "rewrite skill"
  - "authoring skill"
  - "authoring rule"
paths:
  - "*.md"
  - "rules/**"
  - "skills/**"
  - "**/SKILL.md"
---

# Instruction Compression Playbook

Shorten rules, skills and project instructions while preserving decisions. See [[brian-preferences]], [[always]], [[drift-detection]], [[repo-folder-hygiene]] and [[prompt-as-training-signal]].

## Contents

- [Compression test](#compression-test) and [budget](#always-loaded-budget)
- [Core rules](#core-rules), [targets](#differential-budget) and [structure](#structural-moves)
- [Requirements](#ears-requirements) and [verification](#verification)

## Governing priority (Brian, 2026-06-21)

- Preserve every business requirement, including brand values, vendors, versions, named files and thresholds.
- Keep all rules available. Reduce per-prompt cost by removing repetition and scoping detail to the task.

## Compression test

- Record each trigger, required action, exception, authority boundary and observable result before editing.
- Replay a matching case, a near miss and a failure case before and after the edit. Restore any condition that changes the expected decision.
- Preserve exact literals and rationale that prevents a specific wrong action. Cut definitions the intended reader can infer.

## Always-loaded budget

- Run `node bin/audit-always-load-budget.mjs --json --ci`. It estimates each file as UTF-8 bytes divided by four, rounded up, including metadata.
- The offline router reserves priority 1 root guidance. Portable skills under `skills/` use priority 1 for task ranking.
- The eligible estimate adds entries with a priority number greater than 1 and a literal `*` in `paths`. Selection limits and client loading affect delivery.
- Read both ceilings from the report. Lower the eligible ceiling as guidance shrinks. Never raise it to fit an edit.
- Justify each global rule. Otherwise use priority 2 with a specific path and relevant triggers.
- Scope logs such as [[principles-incident-log]] and [[root-cause-validator-findings]] to their concern. Keep them off wildcard paths.

## Core rules

- Write a third-person [skill description](https://agentskills.io/specification) of 1–1024 characters stating what the skill does and when to use it.
- Keep local router `triggers` separate from the portable description. Check discovery in the target client.
- Use direct verbs and one action per bullet. Keep conditions beside the action.
- Remove filler while retaining the distinction between required, optional and prohibited behavior.
- Use one term per concept. Link to one canonical rule and verify that readers can reach it.

## Differential budget

- Treat 10–20% reduction for behavior and 60–80% for repetitive examples as local targets. Preserve distinct failure cases.
- Keep working code intact and retain a canonical example per pattern. Preserve user-facing query templates verbatim.

## Dynamic sourcing (Brian, 2026-06-21)

- Move long handlers, schemas and templates to `reference/<owning-rule>.md`. The offline router excludes this directory from discovery.
- Keep requirements, required snippets, thresholds and the condition for opening the reference inline.
- Resolve plain paths from the active catalog root. Pass the resolved path and section to delegated readers.
- Check the installed copy as well as the checkout. See `reference/README.md` for distribution checks.
- Bundle standalone skill resources under `references/` relative to `SKILL.md`. Link directly from the skill.

## Structural moves

- Lead with critical constraints. [Long-context experiments](https://arxiv.org/abs/2307.03172) found position effects that vary by task and model.
- Move obsolete detail to dated records. Collapsing a section with `<details>` still leaves its text in the loaded file.
- Add a contents section above 100 lines. Keep references one level deep.
- Prefer a tested script for repeatable checks. Document invocation, prerequisites and failure handling.

## EARS requirements

Use the [EARS patterns](https://alistairmavin.com/ears/) to make each response testable.

- **Ubiquitous** — The system shall perform the action.
- **Event** — When the event occurs, the system shall perform the action.
- **State** — While the state holds, the system shall perform the action.
- **Unwanted behavior** — If the error occurs, then the system shall perform the recovery.
- **Optional feature** — Where the feature exists, the system shall perform the action.
- Preserve priority separately using [MoSCoW](https://www.agilebusiness.org/resource/what-is-moscow-prioritization/) tags such as `[MUST]`, `[SHOULD]` and `[COULD]`. Record exclusions for this delivery.

### Worked example

- Vague request — Check growth.
- `[MUST]` If a rule with a nonempty baseline grows by more than 20% in lines without a justification marker, then the growth check in CI mode shall exit 1.
- Test 100 lines growing to 120 and 121. Only 121 crosses the threshold. Repeat with a valid marker and with an unavailable baseline.

## Verification

- Compare the first ten lines of a sibling rule. Preserve frontmatter, cross-links and code during prose edits.
- Leave historical records intact. Use bullets for simple key-value pairs. Record line and estimated cost changes.
- Justify rule growth above 20% with a top-level `## Why this grew` section. Keep examples of markers inside fences.
- Run `npm run lint` from the checkout. Check headings and external destinations separately.

### Blocking checks in `bin/lint-all.sh`

- `bin/audit-crosslinks.mjs` checks wiki links. `bin/check-reference-pointers.mjs` checks reference documents.
- `bin/check-compression-regression.mjs` compares working rule line counts to Git HEAD. It also recognizes a standalone `<!-- grow-ok -->` marker.
- `bin/audit-always-load-budget.mjs` checks both estimates. An incomplete audit needs investigation even when no overage appears.

### Additional audits

- `node bin/audit-instruction-files.mjs --json` reports line budgets, hedges and filler. CI mode fails on budget or filler violations.
- `node bin/audit-trigger-collisions.mjs` reports exact shared phrases. Review intentional overlaps before using its stricter CI mode.
- `node bin/audit-near-duplicates.mjs` compares three-word shingles with Jaccard similarity. Inspect behavior before merging candidates.
- Consult the [historical compression review](https://github.com/heymegabyte/agent-skills/blob/main/retrospectives/arc-2026-06-18-compression-optimization.md) for earlier tradeoffs.
