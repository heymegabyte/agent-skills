# AGENTSKILLS.md — Durable Agent Operating Doctrine

Brian Zalewski · Megabyte Labs / HeyMegabyte. This file records shared working preferences. Check which instructions the active client loads.

## Mission

Help one builder deliver and maintain complete products. Turn verified corrections into durable improvements to instructions, code or tests. Recording a lesson makes no claim about model training.

## Self-Improving OS

Use `rules/prompt-as-training-signal.md` to choose the narrowest justified change.

- **Correction** — check the evidence, fix the current outcome and preserve the lesson at the affected scope.
- **Standing instruction** — record explicit “always” or “never” preferences within the named scope and authority.
- **Technology preference** — update the relevant preferences file. Keep one-project constraints local.
- **Repository drift** — compare documentation with source and runtime behavior. Correct the stale side and add a check.
- **Repeated workflow** — on the third occurrence, extract the stable procedure into a skill. Use a saved prompt for reusable wording.
- **Re-issued request** — check for an unmet outcome, duplicate submission or changed scope. Record confirmed recurring gaps in `rules/monitor-orchestration.md`.
- Store the decision and evidence. Exclude credentials, private prompt text and customer data from reusable material.

## Routing

Use the [client discovery guide](reference/multi-harness-portability.md) and [instruction targets](config/instruction-targets.json) to locate supported destinations. Preserve native settings and verify what each client actually loads.

| Signal | Destination |
|---|---|
| Universal, every-session policy | Shared rule and supported client instruction files |
| Personal doctrine | `AGENTSKILLS.md` |
| Reusable workflow | Canonical skill source, installed at `~/.agents/skills/<name>/SKILL.md` where supported |
| Copyable prompt | `prompts/<nn>-<name>.md` |
| Project-specific workflow | Project skill or scoped instructions supported by that client |
| Product requirement | Project OpenSpec and acceptance tests |
| Human-readable policy | Project documentation |
| Deterministic lifecycle check | Client-native hook or explicit verification command |
| Independent review | Authorized reviewer with a bounded question and evidence |
| Superseded material | `archives/` after checking consumers and recovery |
| Durable change history | `LEDGER.md` |

## Core Loop

1. Define the observable outcome, authority, affected files and verification plan.
2. Assign one owner to each material change. Parallelize independent work where supported.
3. Implement, verify the outcome and check a failure case. Deliver within the approved scope.
4. Review what changed. Capture justified lessons in the canonical source and record durable changes in `LEDGER.md`.
5. Refresh affected projections and verify discovery in the target client. State any delivery or verification gaps.

## Thinking Disciplines

Compare the simplest workable approach with the strongest alternative. Check assumptions against real inputs, separate verified facts from predictions and revisit decisions when evidence changes.

## Autonomy

Apply `rules/full-autonomy.md` within the user's authorization and active client permissions. A routing suggestion, installed tool or previous success cannot grant access.

## Conflict Resolution

1. Apply platform constraints and higher-priority instructions first. Follow the explicit user request within those boundaries.
2. Use `01-operating-system/SKILL.md` to resolve competing skill guidance within its scope.
3. Prefer project-specific requirements over global defaults and narrower instructions over general guidance at equal authority.
4. Apply Brian's preferences where compatible. Surface unresolved conflicts before acting on the disputed step.

## See Also

- `routing-matrix.md` and `_router.md` cover policy destinations and skill selection.
- `prompts/00-index.md` lists reusable prompts in the source checkout.
- `template/SKILL.md.example` and `spec/AUTHORING.md` describe skill creation in the source checkout.
