---
description: "Execute an authorized task with repair and verification checkpoints."
argument-hint: "<task description>"
disable-model-invocation: true
---

# Plan, execute, verify and repair

Use `$ARGUMENTS` as the task. Follow [the process](process.md) and [verification loop](../rules/verification-loop.md).

1. Inspect current source, instructions, tests, prior evidence and runtime. Define the observable outcome, authority and applicable gates.
2. Reproduce the issue or add a failing acceptance case. Assign one owner to each independent change. Preserve other contributors' work.
3. Implement the full outcome and run relevant project type, lint, architecture, flag, unit, integration and build checks. Capture the tested revision and environment.
4. Exercise the real user journey and negative controls. For sites, include homepage-first Playwright checks at the required six breakpoints against an authorized target. Use isolated test tenants.
5. On failure diagnose the cause, repair it and rerun affected checks. After three unsuccessful attempts on the same symptom, reassess the assumption and gather new evidence before another attempt. Keep unresolved failures visible.
6. Update relevant documentation and record reusable lessons in the owning project. For authorized releases apply [delivery checks](../rules/production-delivery-closure.md) and verify the running version separately.
7. Report changes, tests, failures, blocked dependencies and remaining risks. Record unrun checks explicitly.
