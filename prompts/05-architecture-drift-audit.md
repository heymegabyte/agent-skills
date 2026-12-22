# Architecture Drift Audit

## Trigger phrases

- "check for drift"
- "audit architecture"
- "compare docs to code"
- "are we following the architecture"
- "detect drift"

## When to use

A refactor, onboarding or incident requires comparing declared and observed boundaries.

## When not to use

There is no recorded baseline. Document the current architecture and unresolved decisions first.

## Full reusable prompt

```text
Audit architecture drift in the selected repository. Pin the revision and pending changes. Read accepted decisions, specifications, scoped instructions, architecture docs, manifests, deployment configuration and tests. Distinguish proposed changes from active commitments.

1. Extract the expected modules, allowed imports, data ownership, interfaces, build targets, runtime bindings and delivery boundaries.
2. Trace representative production paths from entry point to handler, data store and side effects. Check dynamic loading, generated code, tests, dependency declarations and package exports separately.
3. Cite the requirement and current evidence with file paths and lines. Verify deployed configuration only with authorized access. Record unknown runtime state explicitly.
4. Classify each difference as implementation drift, stale documentation, approved exception or unresolved. Explain impact and urgency. For example, a listed dependency does not prove the live handler uses it.
5. Report proposed fixes, owners and acceptance checks. Keep the audit read-only unless implementation was requested. Verify corrections by tracing the same path again.
```

## Expected outputs

Requirement | Evidence | Difference | Impact | Recommended action | Check

## Verification checklist

- [ ] Each reported difference has a baseline and a current observation.
- [ ] Unconfirmed observations and intentional exceptions remain distinct.

## Related skills

- `architecture-drift-audit`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
