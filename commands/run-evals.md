---
description: "Verify catalog routing offline or evaluate product outputs against an approved baseline using the consuming project’s runner."
argument-hint: "[--ci] [--slug <slug>] [--tag <tag>] [--judge-model <model>]"
---

<!-- <SUBAGENT-STOP>: skip this skill when running inside a subagent. Meta-skills must not leak into spawned subagent contexts. -->
<SUBAGENT-STOP/>

# Run evaluations

## Catalog routing

From the catalog root, run `python3 bin/eval-skill-router.py` with Python 3 and PyYAML 6. Use this for routing requests only.

- Require JSON status `pass` and exit 0. Exit 1 signals mismatches and exit 2 signals invalid evidence. Inspect missing selections, required and forbidden trigger matches and repeatability for each case.
- Routing checks read `evals/router-routing-cases.json` offline. They do not generate product outputs. The product options below do not apply to this command.

## Product suite

1. Locate the consuming project’s runner and `tools/evals/cases/*.json`. Confirm its supported options before invocation. The catalog supplies a [grader](../07-quality-and-verification/llm-evals.md) and [examples](../template/evals/golden-test.json).
2. Validate all case arrays before filtering. Match `--slug` and `--tag` together when both are supplied. Reject duplicate IDs and empty selections. Report missing runners or mandatory evidence as incomplete.
3. Check that every AI feature in scope maps to a case. Report omitted cases and changed fixtures. A filtered run cannot prove the entire release.
4. Load a reviewed baseline pinned to the release, case IDs, dataset and rubric. Compare the same scenarios across prompt revisions. Never automatically select the last run as the baseline.

## Grade and compare

- Match every recorded output to its input and model revision. Apply deterministic checks before requesting a review. Stop on failure and preserve the failed check names.
- For required semantic checks use calibrated thresholds and a fixed embedding revision. Unavailable mandatory checks block completion.
- Apply `--judge-model` only through a supported, authorized provider route. Validate every required 0–5 dimension and compute the mean locally. Keep the candidate separate from judge instructions.
- Apply the dimension floors and composite threshold. A drop greater than 0.5 against a comparable approved baseline is a regression. New cases must pass absolute thresholds.
- Keep failed, incomplete, new and regressed cases visible. Record missing baseline evidence separately from a first run. Report unknown cost when usage is unavailable.

## Preserve evidence

- Append validated records to ignored `tools/evals/results/<slug>.ndjson`. Preserve release and rubric metadata. Read the records back and reconcile IDs and counts before claiming success.
- Report counts, failed checks, score deltas, usage and the evidence location. Redact private excerpts and summarize reviewer observations.
- In `--ci` mode require a nonzero status for failures, regressions or incomplete evidence. Never treat an unsupported flag or absent project runner as a pass.

See [evaluation policy](../rules/evals.md) and [contract validation](../rules/contract-first-ai.md).
