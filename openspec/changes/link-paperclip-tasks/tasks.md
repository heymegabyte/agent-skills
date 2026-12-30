# Link Paperclip tasks

- [x] 1.1 Emit and verify item markers for new registrations without changing deduplication.
- [x] 1.2 Gate new descriptions, audit visible issues and repair reviewed missing links.
- [x] 1.3 Document the rollout and test missing, malformed, ambiguous and stale mappings.
- [ ] 1.4 Verify the authorized live inventory, then reconcile any missing assignments and recheck.

## Verification

The item-link, registration, reconciliation, convergence and initial-purpose suites passed 34 offline checks. The strict OpenSpec validator accepted this change. A registration preview produced four item markers for this checklist. The mocked API covered pagination, preserved notes, conflicts, one confirmed repair, no-op replay and uncertain responses. Live company coverage requires separate authorized readback.
