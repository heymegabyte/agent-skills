# Verify a worker before promotion

These Python 3.9+ helpers run from the skill directory with no third-party dependencies. Only [inspect_orca.py](../scripts/inspect_orca.py) can invoke Orca, and only with an explicitly supplied CLI. The other two helpers process local **observations**. They cannot grant access, dispatch, stop or promote work. With a Markdown-only installation, follow the same checks manually. Keep the ledger and private records outside the checkout. Never include credentials, transcripts, customer names, account IDs or raw server responses.

## Caller and fallback

Use `python3 -B scripts/inspect_orca.py` with no CLI to check the missing-path branch. It performs no subprocess calls. A missing argument alone does not establish absence. The optional flags `--absence-confirmed --independent-authority --no-pending-dispatch` attest to separate verified facts. Only supply them after checking the intended host, delegation and original worker state. Do not use them to override a refusal, cancellation, mandatory Orca placement or pending write.

With a trusted absolute `--cli` path, check both `state` and `route`. Explicit refusal stops the denied action. Missing caller data can mean an ordinary terminal or an older runtime. Check authority separately. A projectless thread needs a verified repository and checkout before edits. A missing or malformed worktree response is inconclusive. A reachable runtime alone grants nothing. A restart, ambiguous path or unrecognized reply needs investigation. For an unreachable runtime, fallback requires independent authority and proof the action has no unresolved predecessor. Preserve the same acceptance and cost limits.

[Caller contract](https://github.com/stablyai/orca/blob/v1.4.327/src/shared/orchestration/orchestration-caller-status.ts#L1-L21) · [Projectless chats and automatic client updates](https://github.com/stablyai/orca/releases/tag/v1.4.327)

## Track each launch

Use [dispatch.py](../scripts/dispatch.py) from the **coordinator** with one private local SQLite file per project across restarts. Use a directory accessible only to the coordinator (mode 0700 on POSIX, private ACL on Windows). Do not place it on a shared filesystem. Reuse the same absolute path. A separate file on a second host cannot prevent duplicate launches. If the ledger is missing or inconsistent, reconcile upstream first.

```text
python3 -B scripts/dispatch.py --ledger /absolute/private/attempts.db < event.json
```

Supply one normalized JSON object per invocation. The ledger stores private snapshots of each accepted update. Use short opaque local aliases for issue, run, task, host, receipt and evidence. Keep the alias mapping and original receipts separately protected. Give `id` a unique local label before each physical attempt. Never send that label as an Orca retry request ID. Use repository-relative path prefixes representing *all* owned files. Avoid alternate spellings, aliases and linked directories. The sample events below are separate inputs with illustrative revisions.

```json
{"op":"reserve","id":"a1","issue":"demo1","run":"run1","task":"test1","host":"local","paths":["src/settings"],"base":"review","commit":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","checkout":"held","retry_of":null,"cause_changed":false}
```

Before `reserve` verify checkout and assignment under the [Paperclip heartbeat protocol](https://docs.paperclip.ing/guides/agent-developer/heartbeat-protocol). A conflict ends this attempt. The example assumes Paperclip owns the issue. A standalone job without that checkout should use an equivalent authorized coordination record separately. Exit code 2 means stop and inspect. Only a **newly committed** reservation returns `start_once_after_preflight`. After a timeout even `reserved` is uncertain. Never repeat the launch from `show`.

Start only a bounded group of independent Tasks, usually at most four and fewer under tighter budgets. Give each its own spec, private receipt, stderr and exit status. Review every result. [Parallel starts](https://github.com/stablyai/orca/blob/v1.4.327/src/cli/skills/guides/orchestration/references/parallel-start.md)

```json
{"op":"started","id":"a1","dispatch":"d1","host":"local","base_ref":"review","child_commit":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}
{"op":"report","id":"a1","dispatch":"d1","outcome":"succeeded"}
{"op":"capture","id":"a1","dispatch":"d1","revision":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","source":"report","passed":8,"failed":0,"evidence_id":"checks1"}
{"op":"review","id":"a1","dispatch":"d1","checkout":"held","revision":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","independently_passed":true}
{"op":"release","id":"a1","dispatch":"d1","status":"release_pending"}
{"op":"release","id":"a1","dispatch":"d1","status":"released"}
{"op":"exited","id":"a1","dispatch":"d1"}
```

- For `started` supply the **observed** execution host, receipt `baseRef` and child `git rev-parse HEAD` before edits. A mismatch holds edits and path ownership. The spec must tell the worker to wait for confirmation. The coordinator compares the actual workspace and base separately.
- `report` records `succeeded` or `failed` once. `capture` stores the verified revision, check counts and an evidence alias. Only pass `independently_passed: true` after a coordinator examined the required checks on that exact revision. A successful `review` validates one Dispatch only. Require all required reviews, a current assignment, fresh checkout and the original release approvals before acting in Paperclip. A completed audit with failed checks can trigger remediation only. Recheck after any revision change.
- `release` records observed `released`, `retained`, `release_pending` or `release_unknown`. Even an exit code of zero can mean pending. For unknown release inspect first and follow the receipt, normally a fresh release request **without** `--retry-request`. Preserve retained agents. Only record `exited` when process and relevant helper exit are proven. No helper closes a tab or deletes a checkout.

## Reconcile interruptions

- Read `{"op":"show","id":"a1"}` for redacted state. A lost start reply takes `{"op":"lost","id":"a1","request":"req1"}` or `request: null` when unavailable. Follow the original CLI recovery instructions and inspect `worker-list --environment local --run {run} --include-remote`, paging through every cursor. Check the original request and server when available. Record `started` on that same reservation only after matching the original Task and Dispatch. An unreachable server or a partial list proves no absence.
- For a proven failed start, record `{"op":"start_failed","id":"a1","dispatch":"d1","process":"exited"}`. Use `live` or `unverifiable` when appropriate. A new reservation needs proven exit, the same Task, host, revision and paths, a new `id`, `retry_of` pointing to the latest Dispatch, and `cause_changed: true`. Three consecutive failed starts stop retries. A failed worker report is a result outside that retry chain. This journal does not reset or reopen failed or cancelled Tasks. Respect a user-directed recovery only after separate reconciliation and authorization.
- Record `{"op":"stop_unknown","id":"a1","dispatch":"d1"}` on an unresolved stop. Record `op: cancelled` only on confirmed cancellation. Keep cancellation across restarts. Fencing or abandonment alone cannot establish exit. Never create a replacement simply to avoid an unresolved record.
- Before release, read `worker-read --dispatch {dispatch} --source auto --limit 50` privately. For `{"op":"source","id":"a1","dispatch":"d1","status":"source_changed"}` drop the old cursor. For `transcript_required` try auto or terminal without a cursor when supported. For `archive_unavailable` consult the verified worker report or Task result. Capture from `transcript`, `terminal`, `report` or `task`. Missing evidence blocks acceptance.

[Recovery and breaker rules](https://github.com/stablyai/orca/blob/v1.4.327/src/cli/skills/guides/orchestration/references/recovery-and-cleanup.md#L19-L91) · [Read sources](https://github.com/stablyai/orca/blob/v1.4.327/src/cli/specs/orchestration-worker-specs.ts#L89-L97) · [Teardown semantics](https://github.com/stablyai/orca/blob/v1.4.327/src/cli/skills/guides/orchestration/references/worker-teardown.md)

## Report host capabilities

Run `python3 -B scripts/readiness.py --ttl-seconds 3600 < observations.json` with the approved freshness window in seconds. [readiness.py](../scripts/readiness.py) emits a local JSON table for a dashboard. Exit 0 means all supplied observations qualify, 1 means limited and 2 means invalid input. Refresh on every dashboard render or expire results at the oldest relevant check. Include every expected client, even unavailable ones. Compare the row inventory with the intended fleet separately. No result updates a live dashboard.

```json
[{"host":"test-laptop","kind":"local","client":"claude","version":"2.1.0","session":"structured","reachable":true,"installed":true,"skill":"orca-coordination","loaded":true,"route":"cloudflare","verified_version":"2.1.0","read_at":"2026-12-29T12:00:00Z","isolation":{"other_account":"hidden","bot":"hidden","child":"hidden","host_mcp":false,"workers":false,"tracking":false,"version":"2.1.0","checked_at":"2026-12-29T12:00:00Z"}}]
```

Use one host alias per deployment and principal. Record actual `local`, `managed-ssh`, `ssh`, `wsl` or `paired` placement, and `structured`, `terminal-chat` or `terminal`. Clients are `claude`, `codex`, `antigravity` and `gemini`. Use the observed three-part CLI version. Set unknown versions, isolation checks or read times to null. A read means a benign authorized fixture using that exact skill, client, session and `native`, `cloudflare`, `litellm` or `project-read` route. For failed reads clear the timestamp. Refresh after account, routing or software changes. The sample intentionally expires.

Use the [host isolation procedure](hosts.md) for the three synthetic visibility checks. Enter `visible`, `hidden` or `unknown`. Record the actual effective bot switches, never the desired settings. This conservative report evaluates the Paperclip-owned workflow on hosts carrying human connectors. Deliberately broader configurations need separate review. Test fixtures never establish live access.

Run `python3 -B -m unittest discover -s scripts -p 'test_*.py'` from the skill directory with Python and Git available. Tests use a temporary checkout, private databases and synthetic observations only.
