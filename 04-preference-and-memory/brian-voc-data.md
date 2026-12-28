---
name: "brian-voc-data"
description: "Interpret customer feedback, preserve the scope of corrections and verify a synthetic preference with the scoped learning router."
version: "3.0.0"
updated: "2026-12-21"
---

# Brian's voice of the customer guide

Use `rules/brian-preferences.md` for stated defaults. The examples below illustrate how to respond to a request.
They establish no new preferences, permissions or claims about the frequency of past behavior.

## Separate observation from interpretation

1. Identify the requested outcome and what the user actually said or did. Keep private details out of shared records.
2. Compare the last result with that request. Record a possible explanation separately from the observed gap.
3. Apply an explicit correction to its stated scope. If scope is unclear, keep the change local and ask only when the ambiguity affects a consequential decision.
4. Verify the revised result against both the correction and the requirements that still apply.

See [analysing a research session](https://www.gov.uk/service-manual/user-research/analyse-a-research-session) for the distinction between observations and findings.

## Interpret common requests

| Request | Response | Check |
| --- | --- | --- |
| “Make it shorter” | Cut repetition and keep the decision, evidence and caveats. | Count characters if a limit was given. |
| “Re-write” | Deliver the complete revised text. | Preserve facts and any required sections. |
| “More appealing” | Identify the audience and sharpen the benefit. | Check that claims remain supported. |
| “Drop-in replacement” | Supply a complete artifact that fits the existing interface. | Exercise it with the current inputs. |
| “Make it work on both” | Identify both named environments from context. | Report actual results for each environment. |
| “Fix this” | Reproduce the failure, repair it and retest. | Show the original case passing. |
| “Why?” | Explain the decision or failure. | Distinguish known causes from hypotheses. |

## Handle follow-ups

- A tighter length limit replaces the earlier limit for the same text. Keep other requirements unless they conflict.
- “Don't remove anything” preserves content. If a hard limit prevents that, identify the conflict before cutting required material.
- A repeated request calls for checking delivery and evidence. A new message can add context without endorsing a previous proposal.
- Silence grants no permission. Continue already authorized work and keep any decision requiring new approval pending.
- Turn aspirations such as “premium” into observable checks for the actual audience. Use [product guidance](wisdom-and-human-psychology.md).

## Decide what to remember

- Keep a one-off edit in the current request. “For this project, use a table in future reports” can support a project preference.
- Confirm that retention is authorized and the destination accepts the data. Preserve the project identity and the source revision.
- Keep recordings, raw messages, personal details and secrets out of the public learning store.
- Follow the [research privacy guidance](https://www.gov.uk/service-manual/user-research/managing-user-research-data-participant-privacy) and [skill capture protocol](SKILL.md).

## Verify a scoped correction

This synthetic candidate exercises `applyScopedLearning` in `bin/scoped-learning-router.ts`. Use only in an in-memory test.
A real record requires its own authorized evidence and exact source revision.

```json
{
  "id": "example-release-report",
  "kind": "preference",
  "key": "release-report-format",
  "value": "Use a table for release results.",
  "scope": "project",
  "projectId": "example-project",
  "explicit": true,
  "confidence": 1,
  "provenanceIds": ["example-confirmation"],
  "sourceRevision": "2222222222222222222222222222222222222222",
  "privacy": "public"
}
```

1. Start with an empty store and `expectedRevision` set to zero. Verify the first record has revision one.
2. For a confirmed correction, keep destination, scope, project and key fixed. Supply fresh evidence and the revision you read.
3. If the revision changed, reread before applying the correction. A different project has an independent history.
4. Run `node --test tests/preference-guidance.test.mjs` from the repository root to verify both acceptance and rejection cases.
