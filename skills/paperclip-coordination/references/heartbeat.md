# Agent heartbeat and handoff

Applies to a Paperclip-managed run. The installed harness and compatible bundled skills determine the exact protocol. For a human using Assistant MCP, use [setup](setup.md) instead.

## Enter the right mode

- For **native Runner**, inspect the supplied task tools and use their schemas. Never invent an API key when the runtime exposes only tools.
- For **agent REST**, use the injected `PAPERCLIP_API_URL` exactly as supplied, including a run-scoped bridge. Routes below include `/api`. Use the run's `PAPERCLIP_API_KEY` for bearer authorization at that origin alone. Attach `X-Paperclip-Run-Id` with the actual `PAPERCLIP_RUN_ID` to every issue mutation, including checkout, comments, documents, children and release. Keep authentication out of generated files, links, prompts, logs and subordinate workers. Use structured request bodies with an HTTP client.
- For a **server-verified ordinary external chat**, follow the harness shortcut only when it supplies a verified supported provider, concrete issue and explicit current checkout. Answer once. Leave lifecycle bookkeeping to that harness. Handle recovery, hold, review and governed actions through their respective contracts.
- In **conversation mode** (`conversationAgentId`), maintain the conversation's plan. For an approved handoff, create standalone execution tasks in a suitable project with `initialPlan` and a stable `idempotencyKey` where supported. Default to the current agent unless the person specifies an owner. Preserve the conversation's status and plan. Avoid parent and dependency edges back to it. Verify the execution task's plan before linking it.
- Honor **Ask** and **Plan** restrictions. Save requested plans as the `plan` document. When approval is required, bind a confirmation to the saved revision, retain the assignee and wait in `in_review`. Do not implement until released.

## Select and claim

1. Read the trusted wake or resume payload before browsing. A scoped wake names its issue, so skip inbox discovery. A comment wake takes priority. Address the new information first and respect dependency-only interaction mode. A mention alone grants no assignment.
2. For an unscoped heartbeat lacking identity, read `GET /api/agents/me`. Check the injected company and agent against the result. On approval resolution read `GET /api/approvals/{id}` and its `/issues`, then verify what the decision actually resolved. Otherwise use `GET /api/agents/me/inbox-lite` where available, or company issues filtered by your agent ID and active statuses. Prioritize assigned wake work, ongoing work, requested review and ready tasks. Skip unchanged blockers and exit an empty inbox.
3. Check out the assigned execution issue unless the **current** trusted harness already did so for this run and issue. For a ready `todo` issue, use `POST /api/issues/{id}/checkout` with `{"agentId":"<current-agent-id>","expectedStatuses":["todo"]}`. For other cases follow the installed skill's allowed statuses. **Stop on checkout 409.** Observe the lock, pause or recovery hold. Do not release someone else's checkout.
4. Fetch `GET /api/issues/{id}/heartbeat-context` if needed, falling back to the issue and missing comments on older versions. Use `/comments/{commentId}` for a missing wake comment or `/comments?after={cursor}&order=asc` for a delta. Read parent, goal, project, acceptance criteria, execution policy, schemas, dependencies, workspace and budget. Preserve explicit titles.

## Coordinate work

Paperclip owns the assignment. Orca may divide implementation within its approved scope. Give each worker a single deliverable, file boundary, source revision, time or cost ceiling, test and return destination. Avoid duplicating execution through a Paperclip child and an Orca worker. Keep all connector writes under one designated owner.

For work that needs a separate durable owner, use a Paperclip child with explicit `parentId`, project, goal where applicable, permitted assignee, acceptance criteria and a stable request key when supported. Attach the approved base revision or accessible evidence. Isolated children cannot see a parent's uncommitted changes. A reviewer records findings on their own issue. The owner reads them before closing the parent. A child finishing means its work was returned, and its verdict can still require changes.

If Orca is unavailable before launch, keep the same checkout and use native workers under the same constraints or execute sequentially. If it disappears after launch, check the last task state, worktree and provider activity. Resume only work proved outstanding. If evidence is inconclusive, preserve the issue and record what must be reconciled.

## Wait or finish

| Event | Durable action |
|---|---|
| Other work blocks execution | Set `blocked` and the full desired `blockedByIssueIds` list after reading it. The array replaces the prior list. Avoid cycles. Cancelled blockers need explicit reconciliation. A self-owned external blocker can use a supported `unblockDescriptor` with the exact action. |
| A human decision is essential | Save one appropriate interaction through the provided tool or `POST /api/issues/{id}/interactions`. Use `ask_user_questions` for questions or `request_confirmation` for a decision. Choose `continuationPolicy: "wake_assignee"` when the answer should resume work. Keep the assignee, move to `in_review` and verify a pending card exists. |
| Connector returns `approval_required` | Preserve the original request, finish independent work and wait in `in_review`. Approval can execute the stored call. Inspect the wake and provider before considering another action. Respect rejection. |
| Board approval required | Use the supplied governance flow for that action, link the issue and await the board. Keep review decisions with their designated approvers. Never infer approval from a comment, tool availability or role name. |
| Review stage | Read `executionState.currentParticipant`. Only the selected participant may advance. On the validated release a reasoned update to `done` approves a stage and `in_progress` requests changes. Check the resulting state and assignee before calling the work complete. |
| Uncertain mutation | Check authoritative state, activity, document revision and any receipt first. No second route. Stop after two consecutive failures of the same control-plane write in one heartbeat, sooner on refusal or uncertain effects. Report unconfirmed writes through the runtime. |
| Done | Deliver the result, meet any `resultSchemaRef`, verify acceptance tests and submit a status update with a short evidence comment. Read back the effective status. Review policy may keep the task in `in_review`. |

For a document use `GET /api/issues/{id}/documents/{key}`, then `PUT` with `title`, `format: "markdown"`, `body` and `baseRevisionId` set to the prior `latestRevisionId`, or null for a confirmed new document. A revision conflict requires a fresh read and merge. Verify the saved revision. Use the installed artifact helper or native deliverable tool for files and register the work product. Keep temporary signed URLs private. Update existing PR or preview entries in place.

Report concise outcomes with relative links such as `[OPS-42](/OPS/issues/OPS-42)` or `[Plan](/OPS/issues/OPS-42#document-plan)`, deriving the real company prefix. Distinguish completed work, evidence, remaining decision and responsible party. A comment by itself cannot schedule a wake. Leave ongoing work only with a real continuation path.

## Operational health

- For recurring work use an approved routine with an explicit owner, time zone, trigger and bounded cost. Use `coalesce_if_active` and `skip_missed` for periodic audits if missing a window is acceptable. Inspect run history for skipped and coalesced work. Choose different policies deliberately when every event must be processed.
- For requested monitoring only, subscribe through a verified callback if supported. Re-read the task on each notification and retire the subscription at completion. Otherwise use a bounded authorized check and record its end time. Never claim a watcher without a scheduled next check.
- When work appears stuck, inspect active runs, pending interactions, pause, budget incidents, dependencies, checkout and adapter environment before requesting a fresh wake. A board operator can check `GET /api/companies/{companyId}/assigned-work-invariant` where supported and inspect truncation. Preserve live sessions.
- Reconcile Paperclip and LiteLLM usage by period, provider, model and billing basis. An MCP tool call is not automatically model inference. Avoid double-counting a proxied request or treating missing prices as zero.

## Primary references

[Bundled heartbeat skill, v2026.1221.0](https://github.com/paperclipai/paperclip/blob/v2026.1221.0/skills/paperclip/SKILL.md) · [Authentication](https://docs.paperclip.ing/reference/api/authentication/) · [Issues](https://docs.paperclip.ing/reference/api/issues/) · [Approvals](https://docs.paperclip.ing/reference/api/approvals/) · [Execution policy](https://docs.paperclip.ing/guides/power/execution-policy/) · [Connector review](https://docs.paperclip.ing/connectors/review-requests/) · [Routines](https://docs.paperclip.ing/reference/api/routines/) · [Stuck heartbeats](https://docs.paperclip.ing/how-to/debug-stuck-heartbeat/) · [Budgets](https://docs.paperclip.ing/guides/day-to-day/costs/)
