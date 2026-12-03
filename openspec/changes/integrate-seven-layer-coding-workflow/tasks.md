## Foundation

- [x] Preserve the blocked RTK rollout record and acceptance links.
- [x] Implement canonical route validation and matched fallback banner/JSONL publication.
- [x] Verify concurrent writes, journal permissions, invalid routes, and symlink failure.
- [ ] Wire publication into the actual consumer paths and verify chat delivery.

## Service admission

| Service | First incomplete item | Evidence or blocker |
| --- | --- | --- |
| Ruflo | R1 | Neither MCP tools nor a CLI on PATH in this session. Direct loop fallback was published once. |
| Serena | S1 | Native symbol lookup and ordered fallback need a consumer canary. |
| Codebase Memory | M1 | Installed v0.12.1 and registered in Codex. Impact-query routing and ordered fallback are pending. |
| Context Mode | C1 | Installed v2.2.4 and registered in Codex. Verbose output routing and bounded fallback need a consumer canary. |
| Cognee | G1 | Durable store and approved scope need qualification. |
| XERJ | X1 | Local endpoint and supported search modes need qualification. |
| RTX | T1 | Approved local endpoint, provider selection, and failure routing need qualification. |

No service has advanced to item 2. Score each next item after its preceding
integration passes. An unverified prerequisite is recorded as pending.

## Verification

From the repository root:

```sh
python3 -m unittest discover -s control-plane/tests -p test_workflow_fallback.py
npm run context:verify
git diff --check
```

The existing context suite passed 16 tests and skipped two opt-in runtime
tests in its default invocation. Test events were written to disposable
directories. The actual Ruflo event was written to the ignored workspace journal.
