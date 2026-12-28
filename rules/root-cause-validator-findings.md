---
last_reviewed: 2026-12-21
superseded_by: null
name: "root-cause-validator-findings"
priority: 2
pack: "core"
triggers:
  - "validator finding"
  - "false positive"
  - "lint error"
  - "static analysis"
  - "validator bug"
  - "tool says orphan"
  - "validator says violation"
paths:
  - "concern:observability"
---

# Root-Cause Validator Findings Before Applying Fixes

Verify that the reported condition violates the actual contract before changing source. Preserve both the original finding and the control that distinguishes it from a false alarm.

## The discipline

1. Record the command, tool version, revision, configuration and input scope. Separate findings from execution errors, unavailable dependencies and skipped checks.
2. Inspect the real path and requirement. Determine what the check measures and whether it is expected to include examples, tests or inactive code.
3. Construct a minimal reproduction and a negative control that differs only in the relevant condition. Check that both outcomes are observable.
4. Reproduce on the unmodified validator. If results disagree with the contract, fix the detector or configuration and preserve both cases in a regression test.
5. Compare old and new detectors against identical source files. Inspect added and removed findings, changed severity and any lost evidence.
6. Resolve confirmed product defects at their source. Verify the affected behavior independently and rerun integration checks.

For reachability checks, index definitions first, then filter live callers. Separate confirmed calls from unresolved dynamic references.
A syntax scan cannot prove every runtime path. Preserve uncertainty when dispatch depends on external registration or generated code.

## Anti-patterns

- Avoid no-op guards, broad exclusions and relaxed thresholds that merely reduce the count.
- Check representative findings across categories and severity levels before a batch edit. Sampling cannot clear unexamined results.
- A passing runtime example does not invalidate a type error. A type check alone cannot prove runtime safety.
- Distinguish a changed report from a changed system. Keep the same test inputs when attributing an improvement to the verifier.

## Historical incident — June 18, 2026

Principle #21 records 1,134 reported orphaned handlers in github-mcp. The historical checker counted pruned branches as active.
The following table is an excerpt of the incident record. Recheck the current revision before acting on any row.

| Server | Pre-patch | Post-patch | Violation class | Real? |
|---|---|---|---|---|
| github-mcp | 1,134 | 0 | orphaned-handler | No — false positive |
| github-hardened-mcp | (skipped) | 0 | — | — |
| stripe-mcp | 555 | 555 | unhandled-tool | Yes — tools in ListTools with no handler |
| stripe-hardened-mcp | 0 | 0 | — | Clean |
| posthog-mcp | 26 | 13 | missing-zod-schema | Yes — tools missing Zod schemas |
| posthog-hardened-mcp | 0 | 13 | orphaned-handler | Yes — handlers not in ListTools |
| All others | 0 | 0 | — | Clean |

## Current verification

- In this checkout, `bin/validate-mcp-tools.mjs` calls `bin/lib/mcp-tool-surface.mjs` to inspect the server tree without starting the servers.
- A line filter that skips only the line containing `if (false)` can still count statements on subsequent lines or discard a live alternative.
- Check live, inactive, nested and alternate branches, plus missing inputs. Confirm that the known live case still triggers the intended diagnostic.
- For prose scanners, preserve the original source line. Check coordinated prohibitions, explicit contrasts and quoted examples in `tests/contradiction-audit.test.mjs`.

## Scope

Apply this process to custom validators, surprising static findings and anomalous coverage. For an unambiguous failure, repair the cause directly and add proportionate regression evidence.

See [verification](verification-loop.md), [error recovery](error-recovery.md), [drift checks](drift-detection.md) and [engineering scope](autonomous-engineering.md).
