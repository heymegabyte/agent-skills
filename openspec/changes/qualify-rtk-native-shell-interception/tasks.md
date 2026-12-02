## 1. Qualification

- [ ] Compare the pinned native hooks against the installed harness APIs and effective configuration.
- [ ] Guard exact-output invocations and keep original authorization when native rewrite eligibility is uncertain.
- [ ] Verify allow, ask, and deny behavior in real harness scopes including OpenCode subagents.
- [ ] Check workspace package-manager resolution and raw parity for the acceptance corpus.
- [ ] Record the observed command path and rollback for each canary profile.

## 2. Completion report exit evidence

- [x] Preserve optional observed and expected exit codes in verified fleet
  reports and rendered summaries. Existing historical reports remain readable.
- [x] Treat an observed exit that differs from the expected code as failing
  evidence before publication. Verify default-zero checks and intentional
  nonzero checks through the fleet completion gate.
