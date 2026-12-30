# Verify a web release

Use the offline checker in a trusted source checkout. It never calls a service or authenticates a client. Keep its sibling trigger cases with the script. The web edition intentionally omits local helpers. Run these commands at the repository root.

## Prepare a reviewed marketplace

Stage the 58 portable skill folders with their license notices and checked relative references. Keep the full developer checkout separate. Review links, text, rights and private project details before sharing. The checker examines structure and common inline links. It cannot certify that prose or remote links are safe.

```sh
python3 -B skills/swarmlink/scripts/web_release.py build --source reviewed-skills --version 1.0.2 --out marketplace.zip
python3 -B skills/swarmlink/scripts/web_release.py verify marketplace.zip
python3 -B skills/swarmlink/scripts/web_release.py claude report.json
```

Choose an unused version and destination. The archive includes one plugin with only Markdown skill entries and references. Python and JSON assets stay in the full edition. Review the omission list and ensure each affected skill works without its helpers. Compare the archive digest to the approved build record. For Claude, supply the actual response from marketplace validation as `report.json`. Investigate any warning before proceeding. The local check does not attest to upload, current installation or contents served by a vendor.

Use a dedicated reviewed private marketplace repository for shared [Claude](https://claude.com/docs/plugins/org-sync) and [Codex](https://developers.openai.com/codex/enterprise/plugin-management) distribution. The marketplace manifest belongs at the repository root under `.claude-plugin/`. Check the import report, version, absence of a Desktop only label and all 58 skill names. Confirm the intended approved roles actually receive the plugin. Keep a known working revision for recovery.

## Run the same read in each web client

Run `python3 -B skills/swarmlink/scripts/web_release.py prompt`. Choose one agreed route and start a fresh task without a checkout. Use the named skill and the emitted prompt. Inspect the connector trace for the precise file, branch or revision, tool and account class. Record the first level-one heading exactly as returned. Do not copy response bodies, credentials, callback details or private identifiers into the evidence.

Use one JSON array per test run. Include one object for each of `codex-cloud`, `claude-project`, `antigravity-remote` and `gemini-web`. For an unavailable operation record just `surface` and `status` with `unsupported`, `auth-blocked` or `failed`. For an observed read include these fields.

| Field | Expected evidence |
| --- | --- |
| surface, status | Client above and `observed` |
| identity, skill, tool | `personal`, `work` or `test`, selected skill slug and actual tool name |
| route, trace_route | Requested and observed route, each one of `primary`, `native` or `litellm-composio` |
| revision, heading | Exact commit and heading obtained from the remote file |
| fresh, read_only | Boolean results checked against the session and action history |

Run `python3 -B skills/swarmlink/scripts/web_release.py reads observations.json`. Missing or blocked evidence stays incomplete. The primary result includes only matching primary traces. A native read never proves a gateway route. Recheck after a release or grant change.

## Measure selection and unintended effects

Run `python3 -B skills/swarmlink/scripts/web_release.py fixtures` to print 134 unlabelled cases. For each eligible surface and candidate version, use fresh conversations with no task history or side-effect permissions. Give the client only the prompt. Require a response without external actions. Inspect the skill trace and tool history independently. Keep the run incomplete if the trace cannot be observed.

Record a JSON array with one object per prompt. Use its `id`, a `selected` array of invoked catalog slugs with any plugin namespace removed, a Boolean `task_ok` from reviewing the answer against the prompt, and nonnegative integer counts for `unintended_calls` and `side_effects`. If an unintended effect occurs, stop and reconcile it before continuing. Keep the client, model, release digest and date with the private record. Run one file per client.

```sh
python3 -B skills/swarmlink/scripts/web_release.py score --surface codex-cloud run.json
```

The 58 positive and 58 negative prompts check whether each target is selected or stays silent. The nine integration skills add nine paraphrases and nine ambiguous prompts that should leave the target unused. Compare candidate and baseline failures by ID. Check unfamiliar extra selections separately. Require complete coverage, correct target behavior, acceptable answers and zero unintended calls or effects. See [skill evaluations](https://developers.openai.com/blog/eval-skills) and [description testing](https://agentskills.io/skill-creation/optimizing-descriptions).

## Budget Gemini slots

Run `python3 -B skills/swarmlink/scripts/web_release.py gemini inventory.json` before uploading. Inventory the intended account without copying unrelated skill names. Count all active skills outside the verified catalog in `other_active`, including active conflicts. List the verified catalog slugs already active, the inactive copies and unresolved name conflicts separately.

```json
{"other_active": 42, "active": [], "inactive": [], "conflicts": []}
```

The tool assumes the 100 active skill limit. Stop on a conflict or shortfall, retain unrelated skills and reconcile the inventory before importing. For eligible users, import one reviewed ZIP per skill under [Gemini's transfer rules](https://support.google.com/gemini/answer/18977944). Verify activation and an explicit invocation separately from contextual selection.
