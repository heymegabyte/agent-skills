**Architect:** Codex
**Architect Role:** Assigned

## Decision

Codex owns this one instruction change. Use a short reference shared by Paperclip, Paperclip operations and Paperclip coordination. Keep repository and image enforcement in [swarml.ink](https://github.com/heymegabyte/swarml.ink/tree/main/docker/agent). At review the controller reconciler is in the same project's `scripts/project-companions.ts`. The provider policy already separates roles and runners. Keep the legal mapping with existing company rules. Confidence 0.95.

[Paperclip checkouts](https://github.com/paperclipai/paperclip/blob/v2026.1207.0/doc/workspace-repositories.md#project-repository-checkouts) can include uncommitted local changes. Use repository-only companions. Verify actual checkout state at each entry, preserving a resumed attempt. Follow the [configured concurrency limit](https://github.com/paperclipai/paperclip/blob/v2026.1207.0/server/src/services/heartbeat/timer-policy.ts) and [resource billing](https://www.daytona.io/docs/en/billing/) without authorizing paid activity.

## Assignment routing

The router directs issue checkout to `skills/paperclip-coordination`. Its assignment path needs the same reference, otherwise the issue owner may miss repository admission. Include this third entrypoint and its generated copies in the link and install checks. Preserve the installed server skill and bridge.

## Verification and recovery

Verify links, packed resources, installation and replay locally. Preserve the previous catalog revision for rollback. A packaged skill does not prove discovery by a live agent. No approved OpenCode route was available for this cross-client policy change.
