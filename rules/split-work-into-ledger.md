---
priority: 3
pack: "core"
triggers: ["split work into the ledger", "split-work-into-ledger", "decompose into backlog items"]
---

# Split work into the ledger

Use a ledger when a request spans several independently verifiable outcomes. Keep a narrow change focused. The original request determines when the work is complete.

## Capture the request

- Preserve the original prompt and supplied files, including ProjectSites briefs in Downloads. Summarizing a source grants no permission to move or delete it.
- Removal requires explicit authorization for that file and a verified recoverable copy. Respect stricter project retention and privacy rules.
- Read large inputs in sections. Record the source revision or digest and the ranges reviewed. Keep sensitive content out of shared logs.
- Map every requirement, exclusion and acceptance check to a ledger item. Reconcile the list against the source before relying on it.
- Reuse existing [OpenSpec changes](openspec-change-ownership.md). Assign one owner per change and record dependencies, verification steps and affected consumers.

## Execute and verify

- Work on one coherent outcome per cycle. Run independent changes concurrently where authorized. Serialize conflicting writes.
- Verify the actual outcome against the relevant revision. Record the check, result and outstanding gaps. A checked box alone cannot prove delivery.
- Continue with the next ready item in the current run while authority and budget permit. Respect an explicit planning-only request, single-cycle limit, pause or stop.
- When a dependency blocks one item, record it and finish independent work. Follow the [loop limits and recovery rules](loop-driven-development.md).
- At a limit, checkpoint the verified revision, unfinished requirements, failures, job handles and next safe action. Inspect active jobs before retrying.
- Report completion only when every requested outcome has supporting evidence. Keep any unmet requirement visible and distinguish it from optional ideas.

## Example

For a migration and a consumer update, record both items. After verifying the migration, test the consumer against the new contract. If publication is pending, retain the release handle and resume by checking its status.
