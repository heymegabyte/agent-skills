## Independent Ubuntu Codex worker profile

The profile at `~/.local/share/emdash-graph-fleet/profile-codex-0.160.1-context-2.2.4-rtk-1.2.1` inherits the approved Codex 0.160.1 worker template. Inside a network-isolated Bubblewrap startup check, Codex listed the proposed Context Mode registration and RTK reported version 1.2.1. The server matched SHA-256 `2e2069d61962a231d19d340beb82b94ccf2de13ec527455987e5cff10d6223b2`. The declared server allowlist is `ctx_stats` and `ctx_search`. Its state is scoped to the temporary worker home. The template contains no subscription credential.

## Authenticated scheduler canary

The Git-pinned scheduler at `57005000cc5a4d6c88aae75e115dc1f6e2c01003` submitted a read-only task through a disposable Ubuntu gateway using runtime `8167c6d1418b923986b475b93f3078668ce73375`, the existing scoped subscription source, and the approved Codex provider relay. Run `61ab61af-1c78-4158-a895-008cf49a8688` exited 0 in 99.89 seconds. The host graph receipt matched the admitted task, checkpoint and checkout. The native tool results contained the full indexed `amberSpruceCodexSchedulerMarker` and Context Mode statistics. The explicit RTK search and recall reported exit 0, and the native recall result contained the previously omitted diagnostic. The provider reported 168,935 input tokens, including 152,960 cached input tokens, and 1,531 output tokens.

Native Codex used the default RTK recall, which returned only omitted lines. An independent check with the same pinned profile and fixture measured 16,152 bytes of raw stdout, 2,219 preview bytes, and 14,036 omitted bytes from default recall. A full recall independently matched all 16,152 stdout bytes with SHA-256 `4cc409cc740735476333f416604aad8a70014e01d52ec6d70fb54868e8a174ba`. The later registered-runner jobs verified full recall by comparing its native SHA-256 to independent stdout.

The local bare remote stayed at seed commit `89bfb1c2957c89fa565ed4cf3819b652529f5da9`. The disposable gateway exited, its listener was released, and the private worker home and disposable checkout were removed. The live Codex graph gateway and relay stayed active. The sanitized native observations and recovery proof are in `~/.local/share/emdash-graph-fleet/evidence/61ab61af-1c78-4158-a895-008cf49a8688.json`. At the time of this disposable run, the persistent gateway still selected the original Codex profile. The registered Actions jobs below verify the combined profile through disposable gateways.

## Provider-backed exact recall on registered runners

The opt-in reusable workflow creates a private disposable gateway, scheduler state, checkout, and local bare remote. The worker uses the installed scoped Codex subscription. Each fixture has a new random graph symbol and concealed RTK diagnostic. The verifier checks the native graph and Context Mode responses, absence of the diagnostic from the RTK preview, its presence in recall, and a native full-recall SHA-256 against independent raw ripgrep stdout. The existing scheduler separately validates the admitted graph receipt and agent completion. The normal repository loop and publication steps are skipped.

| Runner | Gateway run | Scheduler duration | Full output | Evidence |
| --- | --- | ---: | ---: | --- |
| Ubuntu Proxmox 01 | `498fa4af-2b83-4982-b882-848975b990a5` | 95.95 s | 12,555 bytes | [Actions job](https://github.com/heymegabyte/projectsites.dev/actions/runs/46912566149/job/143571672373) |
| Ubuntu Proxmox 03 | `8ed603a2-b57b-469e-bf23-230f64ef75fa` | 95.50 s | 12,555 bytes | [Actions job](https://github.com/heymegabyte/projectsites.dev/actions/runs/46911199990/job/143566822795) |
| Ubuntu Proxmox 02 | `52cfe8b6-fd9e-4211-98a7-1a2c8c13130a` | 105.76 s | 12,555 bytes | [Actions job](https://github.com/heymegabyte/projectsites.dev/actions/runs/46911776957/job/143569078754) |

Runners 02 and 03 pinned `30d218e74f811b0c7f80540a8170c4b207ce0c3f`. All three downloaded receipts confirmed exit 0, matching full recall, a host graph receipt and an unchanged disposable remote. Runner 03 also passed a second invocation. Runner 01 initially returned all five native observations and provider exit 0, but failed outer scheduler acceptance. The artifact only recorded the failure stage, so the cause remains unknown. The follow-up implementation at `af8649026b94cd04c25bd3326cfdd39a37339715` makes the completion report shape explicit and exposes the scheduler's bounded failure category. [Initial runner 01 job](https://github.com/heymegabyte/projectsites.dev/actions/runs/46911688444/job/143568564547).

Runner 01 passed the retry at `af8649026b94cd04c25bd3326cfdd39a37339715`. The temporary caller branch and detached worktree were removed after the receipts were collected. A cancelled attempt left an unused private fixture directory. It contained no admission and no unpublished work, and was removed after verifying there was no live process using it. The canary now handles SIGTERM through its normal cleanup path. A local test verified the temporary-directory cleanup and exit 143.

The terminal graph project IDs and missing disposable roots were matched before manual removal. Automated cleanup later passed a registered-runner canary. [Scoped lifecycle verification](../expire-disposable-graph-indexes/evidence.md).

An independent [runner 02 repeat](https://github.com/heymegabyte/projectsites.dev/actions/runs/46912821331/job/143572594161)
also passed on `af864902`. Gateway run `01f6860f-0ebd-4989-bf18-a996d8d2ee4b`
exited 0 in 95.06 seconds. The native full-recall hash matched independent
12,555-byte stdout, SHA-256 `b99b9e37f37ac37c979ba785d0df8851d4eeafe150c3fe72cb63d82dc951ad18`.
All five native observations passed, the host graph receipt matched, and
the disposable remote retained its seed commit.

A subsequent Ubuntu readback confirmed the persistent graph gateway process uses the harness configuration that selects the combined profile. The authenticated health RPC returned success and the relay was active. This readback verified current configuration and health. [Provider-backed disposable qualification](#provider-backed-exact-recall-on-registered-runners).

## Persistent Ubuntu graph gateway activation

The dedicated `emdash-graph-gateway.service` selected the qualified
`profile-codex-0.160.1-context-2.2.4-rtk-1.2.1` by changing only
`profileRoot`. The endpoint directory was idle, the credential-free
profile matched the runner declaration, and the private prior settings
were retained as `graph-harness.pre-context.2NkfPm`. Authenticated
health passed on PID 3099941. The provider relay and general gateway
retained PIDs 2801420 and 2964239.

The first provider-backed turn on the persistent endpoint,
`17cb4487-8ca9-4c2e-bc5e-9e9829c8d4e2`, verified all five native
observations in the same newly created worker log. Full recall matched
12,555 independent stdout bytes, SHA-256
`815240f46c345fbcaeb7ea46f480fe80c7e92d7fb0c2757a858936094bb377a1`.
The scheduler rejected completion because the report included an
unrelated blocked GitHub check. The disposable remote did not change.

After the fixture instructions limited the report to its own checks,
run `3d3de54c-8602-44cb-8eb7-1bf166e11042` passed in 82.95 seconds.
Its retained report had four passing checks and the same exact recall
SHA-256. The host graph receipt existed for the same run, and base,
result, and disposable remote main all matched
`1ad31463f20569a6fc06b7d6a1e047b2ed3f0113`. The fixture and isolated
scheduler source were removed after retaining the verification evidence.

Independent readback matched the host graph receipt to its admission, confirmed one completed graph call with zero failures, and reproduced the full-recall hash from independent ripgrep stdout.
