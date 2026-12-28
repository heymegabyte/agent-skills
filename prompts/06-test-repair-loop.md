# Test Repair Loop

## Trigger phrases

- "fix the tests"
- "repair CI"
- "tests are failing"
- "broken tests"
- "CI is red"

## When to use

A test is failing or intermittent and you need to identify the cause.

## When not to use

You only need a status report or an unrelated formatting change.

## Full reusable prompt

```text
Repair failing tests in the selected project. Identify its package manager, runtime, project scripts and required services. Pin the revision and preserve concurrent edits. Use isolated fixtures and block real notifications, charges and production mutations.

1. Reproduce the original command. Capture the exit status directly. In Bash, enable pipefail before piping logs through tee. Use a private temporary directory and redact sensitive output.
2. Record the exact failing case, expected behavior, observed result, seed and environment. Compare with a verified baseline before calling a failure pre-existing.
3. Distinguish implementation defects, obsolete expectations, nondeterminism and missing prerequisites. A passing retry does not resolve an intermittent failure.
4. Establish a failing regression case and a negative control. Fix the underlying defect. Change expectations only when evidence confirms the contract changed. Never weaken assertions, skip coverage or raise retry limits to obtain green output.
5. Rerun the focused case and control, then the relevant suites and original command. Inspect skipped cases, missing fixtures and unintended changes. If blocked, preserve the reproduction and report the specific blocker.
```

## Expected outputs

Failure | Root cause | Revision | Repair | Focused result | Suite result

## Verification checklist

- [ ] The original failure and nearby negative control are independently verified.
- [ ] Unrun, skipped and intermittent cases remain visible.

## Related skills

- `test-repair-loop`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
