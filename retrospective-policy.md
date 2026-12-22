# Retrospective Policy

At the end of each Claude Code turn, decide whether a durable lesson belongs in the shared system. Apply the same review manually when another client lacks the hook.

## When to run

Use `agentskills-retrospective` when any of these signals reveals a reusable improvement.

- A follow-up exposed an avoidable omission, missing checklist, verification step or safety guard.
- A correction changed a durable preference, stack choice or operating principle.
- A task recurred or a multi-step procedure would save a future agent from rediscovering it.
- A stale instruction, missing test or architecture mismatch changed the outcome.

Skip one-off clarifications, routine mechanical edits and informational answers with no reusable finding. If an existing lesson already covers the case, check whether it needs a correction before adding anything.

## Record the result

- Use `routing-matrix.md` to choose the narrowest applicable destination. Preserve project-specific decisions in the project.
- Record only the reusable decision, its scope and supporting evidence. Exclude credentials, private transcripts and customer details.
- Verify the change, then append a record using the [ledger template](LEDGER.md#entry-template) in the owning checkout. Include the reason, affected files, repository sync, verification and remaining risk.
- Use the actual UTC completion time and available session and turn identifiers. Omit unavailable identifiers. Never copy placeholder values as evidence.

```text
RETROSPECTIVE_DONE session=<id> turn=<id> timestamp=<YYYY-MM-DDTHH:MM:SSZ>
```

## Stop hook behavior

- Check the current client's effective registration. A script on disk or a silent hook cannot establish completion.
- In a source checkout, run `node bin/retrospective-reminder.mjs LEDGER.md` with the repository's supported Node runtime. This read-only advisory also works independently of Claude Code.
- Put the real marker on its own line outside code fences. Use whole UTC seconds. Optional identifiers accept letters, digits and `_.:@-`. Omit sensitive identifiers.
- The reader selects the latest valid timestamp no later than now. A record exactly six hours old is still recent. Older or missing evidence produces a diagnostic on standard error.
- Use a regular UTF-8 ledger up to 2 MiB. If the file is unavailable or the reader cannot run, inspect the latest verified entry manually. Check work from this turn even when another turn recorded a recent review.
- The local macOS Stop adapter returns success and can separately launch a sync dry run. Check actual repository state before recording synchronization.

## Related guidance

- `rules/prompt-as-training-signal.md` covers durable corrections. `repo-sync-policy.md` covers affected consumers.
- Check the [Claude Code hooks reference](https://code.claude.com/docs/en/hooks) for the active client's Stop protocol.
