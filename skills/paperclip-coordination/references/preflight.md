# Verify Paperclip observations

Run from this skill directory with Python 3.9+ and the standard library. The [examples](preflight.json) contain synthetic observations. For a real check, supply just the selected object's contents on stdin. Collect fresh evidence from authorized surfaces. Replace identifiers with consistent short labels using letters, digits, dots, underscores and hyphens. Keep all private inputs outside the repository. Omit credentials, headers, raw logs and personal details.

```sh
python3 -B scripts/preflight.py runner < "$PRIVATE_OBSERVATION"
python3 -B -m unittest discover -s scripts -p 'test_*.py'
```

The second command requires the source repository. The [checker](../scripts/preflight.py) reads up to 256 KiB. Exit 1 blocks the check and 2 indicates invalid input. For single checks, exit 0 means the supplied observations passed. For event replays it means processing finished. Read every decision. These tools make no network calls, grant no permissions and perform no writes. Missing or stale evidence blocks the affected step.

## Skill delivery

- `runner` — Record the [Runner](https://docs.paperclip.ing/reference/adapters/paperclip-runner/) provider, version, home mode, host files and actual inventories at cold start and after restart. Resolve the built-in skill, selected skill and a harmless approved tool. Verify its read each time. Isolated homes need injection. Preconfigured homes skip setup and require host provisioning for native Codex or ACP Claude. Treat unknown versions or providers as needing verification.
- `policy` — Check the [company policy](https://docs.paperclip.ing/reference/api/company-skill-policy/) is materialized. Use read-only `POST /api/companies/{companyId}/skill-policy/evaluate` as the original source owner for each action in the example with approved and denied Git locators in `resource`. Use the authenticated caller or an authorized evaluation principal. Keep one policy revision across all six responses. Confirm a separate revoked test fixture denies the same owner's update. Block automatic refresh on drift, legacy defaults or missing evidence.

Pin the skill UUID and saved version UUID independently of policy revision. Pass a timeout-bounded authorized native `load_skill` callback to the [reader](../scripts/skill_pages.py) as `load_reference(fetch, skill_id, version_id, path)`. It returns text and file names. It checks [native response fields](https://github.com/paperclipai/paperclip/blob/v2026.1221.0/server/src/services/native-runtime/native-skill-library-tools.ts), independent UTF-16 and file cursors, size and digest. Stop on incompatible schema, duplicate files, missing pages or changed versions. Limits are 16 MiB per reference, 10,000 files and 3,000 pages.

To compare a saved reference with trusted source, replay one decoded native JSON result per line in request order, starting both cursors at zero. Hold each exhausted cursor at its terminal count. Repeat for each file.

```sh
python3 -B scripts/skill_pages.py "$SKILL_ID" "$VERSION_ID" references/setup.md references/setup.md < "$PRIVATE_PAGES"
```

## Identity, cost and review

- `assistant` — Per client, check [Assistant MCP](https://docs.paperclip.ing/reference/api/assistant-mcp/) human OAuth with `paperclip_connection`, expected caller, company and read scope. Match a known permitted read and confirm denial for a revoked test connection. Preserve Cloudflare Access.
- `operator` — Resolve the [responsible person](https://docs.paperclip.ing/connectors/access-model/) again after reassignment. Bind the per-user grant and LiteLLM Composio session to that human and verify membership, action and connected account. Exclude unattended work.
- `billing` — For [subscription-only Antigravity](https://docs.paperclip.ing/how-to/antigravity-auth-and-models/), verify **Use paid AI credits** is off for this connection. Wait at exhaustion. Check a separately approved metered LiteLLM job using `route=litellm` with `meteredApproved`, `creditFresh` and `budgetReserved` all true.
- `evidence` — Keep the Paperclip owner. End the attempt on checkout conflict. Define suites before dispatch and independently verify results against the issue and revision. Even [successful Orca work](https://github.com/stablyai/orca/blob/v1.4.327/src/cli/skills/guides/orchestration.md#L185-L193) may need remediation. Hold deployment and closure on missing, skipped or failing tests. Preserve human approval gates.

## Replay up to 1,000 ordered events

[Replay logic](../scripts/admission.py) models decisions offline. Rebuild from committed history on restart. Never repeat side effects from historical decisions.

- `budget` — Use one company and [policy window](https://docs.paperclip.ing/reference/api/costs/#budget-reservations) with opening spend and no prior holds. Require a positive estimate and a real serialized reservation before dispatch. At the limit, wait. Settle once per run against final cost. Use null for unknown cost and retain the hold.
- `wakes` — Use one issue. After two no-progress runs, record one [blocker](https://docs.paperclip.ing/how-to/debug-stuck-heartbeat/) with owner and next events. Prefer event-driven wakes. Coalesce repeated event IDs. Wait without model calls until every cause clears through verified events. Recheck ownership and resume the original issue once.
