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
- Verify the change, then use the entry template in `~/.agentskills/LEDGER.md`. Include the reason, affected files, repository sync, verification and remaining risk.
- Use the actual UTC completion time and available session and turn identifiers. Omit unavailable identifiers. Never copy placeholder values as evidence.

```text
RETROSPECTIVE_DONE session=<id> turn=<id> timestamp=<YYYY-MM-DDTHH:MM:SSZ>
```

## Stop hook behavior

- Check the current client's effective hook registration. The presence of a script does not establish that it ran.
- The inspected macOS `~/.claude/hooks/agentskills-stop-gate.sh` returns success and may emit a reminder on stderr. It can also start a separate dry-run sync.
- The script reads the first matching marker and can warn when a parseable timestamp is over six hours old. A template line can match before a completed entry.
- A missing ledger, missing timestamp or silent hook leaves completion unproven. Check the actual entry, turn and verified outcome before treating the review as complete.

## Related guidance

- `rules/prompt-as-training-signal.md` covers durable corrections. `repo-sync-policy.md` covers affected consumers.
- Check the [Claude Code hooks reference](https://code.claude.com/docs/en/hooks) for the active client's Stop protocol.
