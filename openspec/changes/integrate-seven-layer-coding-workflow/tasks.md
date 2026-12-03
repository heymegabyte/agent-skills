## Foundation

- [x] Preserve the blocked RTK rollout record and acceptance links.
- [x] Implement canonical route validation and matched fallback banner/JSONL publication.
- [x] Verify concurrent writes, journal permissions, invalid routes, and symlink failure.
- [ ] Wire publication into the actual consumer paths and verify chat delivery.

## Service admission

| Service | First incomplete item | Evidence or blocker |
| --- | --- | --- |
| Ruflo | R1 | Neither MCP tools nor a CLI on PATH in this session. Direct loop fallback was published once. |
| Serena | S2 | S1 verified with native MCP symbol and reference lookup, then scoped ripgrep when neither primary nor scoped graph lookup was available in the active session. |
| Codebase Memory | M1 | Installed v0.12.1 and registered in Codex. Impact-query routing and ordered fallback are pending. |
| Context Mode | C1 | Installed v2.2.4 and registered in Codex. Verbose output routing and bounded fallback need a consumer canary. |
| Cognee | G1 | Durable store and approved scope need qualification. |
| XERJ | X1 | Local endpoint and supported search modes need qualification. |
| RTX | T1 | Approved local endpoint, provider selection, and failure routing need qualification. |

Score each next item after its preceding integration passes. An unverified
prerequisite is recorded as pending. After S1, S2 scored 0.86. Separate
native symbol edit tools fit Serena’s ownership, and the remaining uncertainty
is whether a scoped editing profile can preserve untouched bytes and restrict
file mutations to the active task. The default profile remains navigation-only.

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

## Local runtime qualification

Serena v2.1.0 commit `5e4f5cd173c7ff3eed37ee3f1de6c266b937c5dc` exposed
individual symbol tools with `--agent-interface tools`. An isolated Python
fixture found the requested symbol and its caller through MCP. Codex read
back the persistent stdio registration with only the three symbol navigation
tools enabled. The prior configuration is retained in
`~/.codex/config.toml.before-seven-layer-serena`. The fallback run used scoped ripgrep and recorded the actual reason in the
private event journal before presenting the same banner in chat.

OMEN and Legion exposed their local Ollama model catalogs and RTX devices.
OMEN returned a 768-dimensional synthetic embedding from
`nomic-embed-text:latest`, and its runtime reported 335,743,549 GPU bytes
allocated to that model. T1's consumer policy and fallback are still open.

The fallback foundation is published at `e19e60a3`. Both hosted workflows
for that commit succeeded. The RTK OpenSpec acceptance link above remains
the record for the separate fleet rollout.
