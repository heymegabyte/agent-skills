# Supervised work and recovery

Read the running binary's guides first. Examples use `ORCA` as the placeholder in [SKILL.md](../SKILL.md). Replace `{...}` with actual IDs returned by the intended runtime. Run one step at a time from its matching role. Keep issue content out of shell strings. For longer specs and reports use reviewed files and the guide's file options.

## Choose a mode

| Goal | Mechanism | Expected evidence |
|---|---|---|
| Pass a fact | `ORCA orchestration send --to orca_session_id:{session} --subject "Fixture" --body "Use the staging fixture" --json` | A receipt means stored. It does not prove the recipient read it. |
| Transfer ownership without a supervised return | `ORCA agent launch --worktree path:{absolute-path} --agent codex --prompt "Review the agreed change" --json` | Verify the launch receipt and target session. Clarify the new owner and follow-up channel. |
| Get a testable result back | Run, Tasks and supervised Dispatches below | Verify each active attempt and its evidence. |
| Operate a shell, server or REPL | Use the `orca-cli` guide with an exact terminal selector | Never send instructions to agent terminals as keystrokes. |

Do not send to a finished Dispatch just to check status. A message can start follow-up work. Prefer `worker-show` and a scoped `worker-read`.

## Coordinator

**Define the contract.** Link the verified Paperclip company and issue to an Orca Run in a private task record. The Paperclip run ID, Orca Run ID, Task ID and Dispatch ID all have different meanings. A new attempt gets its own Dispatch. Include the goal, exact paths, non-goals, base revision, host, acceptance tests, reporting format, budget, time limit and permitted tools. Restrict further delegation unless explicitly budgeted. Give workers sanitized evidence in place of unrelated history and secrets.

**Inspect before creating.** If a Run exists, inspect it with `ORCA orchestration run-show --id {run} --json` when supported. Verify the active coordinator. Avoid `run-use` as a lookup because it changes ownership. Check the current checkout, project base, modified files, host capacity and setup policies. The following example assumes no existing Run and a trusted repository.

```text
ORCA orchestration run-create --environment local --objective "Review a settings change against the agreed acceptance tests" --json
ORCA orchestration task-create --environment local --run {run} --task-title "Audit settings" --spec-file {reviewed-spec-path} --json
ORCA orchestration task-list --environment local --run {run} --ready --json
ORCA orchestration worker-start --environment local --run {run} --task {task} --worktree new-child --name settings-audit --base-branch {reviewed-ref} --agent codex --setup skip --json
```

**Check placement before writing.** Use a private [dispatch journal](verification.md) to reserve disjoint paths first. New children start from the repository default base. Resolve the reviewed ref to a full commit on the execution host before starting. The worker spec must require checking the actual child HEAD and awaiting the coordinator's placement confirmation before edits. Compare the receipt's `baseRef`, actual host and child commit to the reservation. Stop on a mismatch. For paired workers replace the start's `--environment local` with `--on {server}` and use its exact repository selector. Keep the Run on the coordinator's Orca. [Worker flags](https://github.com/stablyai/orca/blob/v1.4.327/src/cli/specs/orchestration-worker-specs.ts#L54-L67)

Verify `--run`, `--spec-file`, `--ready` and `--setup` in the installed build. For a dependent review, add `--deps '["{prerequisite-task}"]'` to its task creation where supported. If unavailable, sequence the steps and wait for verified prerequisites. A dependency alone does not transfer files. Before review, ensure the reviewer can access the exact patch or revision. The Run itself schedules nothing. Dispatch ready Tasks only. A [successful audit](https://github.com/stablyai/orca/blob/v1.4.327/src/cli/skills/guides/orchestration.md#L185-L193) can unblock dependents despite failed checks. Dispatch promotion manually only after reviewing all required results on the intended revision and rechecking Paperclip checkout. End the attempt on a checkout conflict.

`--setup skip` avoids routine setup on a new worktree. Review `.worktreeinclude` and shared directories separately. If approved setup is required, follow project policy, wait for readiness and test dependencies. For an existing worktree use its explicit selector and omit creation flags. Keep writes isolated. Verify the start receipt's host, session mode, effective model, workspace and Dispatch ID. A repeated name can create another worktree. Do not use a name as an idempotency key.

**Handle mail.** On a wake-capable Orca runtime yield after dispatch and handle each wake. Otherwise use the documented bounded wait and resume path. Keep Paperclip run deadlines in view. A coordinator receiving a full chat message acts on that message. If instructed to check mail, use the wake's exact command. For a bound coordinator, `ORCA orchestration check --run {run} --json` consumes messages. Handle every record and drain until empty. Older versions can require `--ack {delivery}`. Monitoring scripts use `--peek` only. Reply to a verified question with `ORCA orchestration reply --id {message} --body "Use the agreed scope" --json` where supported. Avoid unnecessary wakeups.

**Separate decisions from permissions.** Use `gate-create --task {task} --question "Which approved design?" --options '["compact","full"]'` under `ORCA orchestration` for a coordinator decision. Resolve it with `gate-resolve --id {gate} --resolution "compact"` after an authorized choice. Check the first resolution. If an approval, expense or permission belongs to a person or Paperclip, refer it there and keep dependent work pending. Never use a gate as authority to elevate privileges.

## Dispatched worker

Use the injected preamble's exact IDs and role. Check the paths, tool and write limits. For a blocker, ask the coordinator using `ORCA orchestration ask --question "Which fixture is approved?" --options "existing,synthetic" --json`. Await the answer or resume via the returned message ID. A passive progress note via `task-update --note` is available in some builds. Check local help for whether to supply `--id`.

From the dispatched pane only, send one final report using that Task and current Dispatch. This sample reports a completed read-only review with two findings.

```text
ORCA orchestration send --type worker_done --task-id {task} --dispatch-id {dispatch} --subject "Settings review complete" --body "Reviewed the assigned revision. Two mobile checks failed. Evidence is in the agreed private report. No writes." --outcome succeeded --json
```

Use `failed` if unable to finish. A completed audit can succeed while finding failures. Include findings, changed files, exact tests, base and resulting revision or report location, and outstanding work. For edits add `--files-modified` using the guide's CSV format. Omit `--to` for completion and never broadcast it. If the reply is uncertain, reconcile its original status before following the guide's request recovery.

## Reconcile and close

- Match the active attempt using `ORCA orchestration dispatch-show --task {task} --json` and `ORCA orchestration worker-show --dispatch {dispatch} --json`. For targeted evidence use `ORCA orchestration worker-read --dispatch {dispatch} --limit 50` privately. Reject stale attempts. Compare the owned diff, review findings and test results yourself. Integrate in dependency order and rerun boundary tests.
- A timeout, `lost`, `stop_unknown` or a connection loss cannot prove exit. Restore the original connection and inspect the worker and any downstream write. Use the exact recovery request ID from a failed receipt only for its original operation. A confirmed failed attempt can use `worker-start --task {task} --retry-of {dispatch} --agent codex` under `ORCA orchestration` after correction. Recheck the workspace and host first. Repeat the correct `--on` for a remote retry. Retain the same Task and latest failed Dispatch. Reconcile a lost receipt before any retry. Stop after three failed starts in one chain. Preserve cancellations across restarts.
- Capture redacted revision, result and verification evidence **before** release. Terminal output may disappear. After accepted completion, release only owned resources via `ORCA orchestration worker-release --dispatch {dispatch} --json`. Respect `release_pending` and `release_unknown` recovery guidance. A release may be retried differently from a start. Never close unrelated terminals, force-remove worktrees or reset runtime-wide state. Stopping a worker can also stop its helpers.
- Give the accountable owner a short record with issue, run, tasks, dispatches, revision, evidence, decisions, limits and next step. Verify the actual external result before any approved Paperclip state transition. Keep sensitive identifiers and data in the authorized workspace.

## Primary sources

[Orchestration guide](https://orca.dev/docs/cli/orchestration) · [CLI reference](https://orca.dev/docs/cli/reference) · [Command specs](https://github.com/stablyai/orca/blob/main/src/cli/specs/orchestration.ts) · [Worker flags](https://github.com/stablyai/orca/blob/main/src/cli/specs/orchestration-worker-specs.ts) · [Messaging flags](https://github.com/stablyai/orca/blob/main/src/cli/specs/orchestration-send-spec.ts). Upstream source can precede a release. Verify every optional flag against the installed version.
