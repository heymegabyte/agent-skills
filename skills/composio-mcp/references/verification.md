# Verify the route and each operation

Use the [offline checker](../scripts/check_operations.py) from the skill directory with Python 3.9+ and a fresh, private observation file. Inputs are normalized evidence from approved surfaces. The linked fixtures use invented identifiers and outcomes. Never copy their results into a live decision. Substitute consistent short pseudonyms for account, tenant, caller, resource, event and operation identifiers. Keep raw arguments, credentials and event logs outside this package.

```sh
python3 -B scripts/check_operations.py access < references/access.json
python3 -B scripts/check_operations.py batch < references/batch.json
python3 -B scripts/check_operations.py guides < references/guides.json
```

The batch example deliberately exits 1. Exit 0 means the supplied evidence passed, 1 means review or hold, and 2 means invalid input. Inputs are limited to 256 KiB. Labels use letters, digits, hyphens, dots and underscores. The checker cannot contact a service, grant permission, persist a receipt or execute an operation. The source repository includes tests runnable with `python3 -B -m unittest discover -s scripts -p 'test_*.py'`.

## Confirm access before enabling Composio

Record [seven probes](access.json) for one deployed gateway and client version. Inspect [effective LiteLLM grants](https://docs.litellm.ai/docs/mcp_grant_access) and [server controls](https://docs.litellm.ai/docs/mcp_control). Each source flag records whether that path grants reach to Composio after policy evaluation. Include server-specific tool permissions that grant access even without an explicit server entry. Record any additional source under `other`. Missing proof is a hold. Repeat after group, key or proxy changes.

Verify the authenticated gateway caller separately from upstream OAuth. For assigned test users A and B request their respective private markers, verify isolation against the other fixture and retain distinct gateway evidence references. Record only successful markers. `invoked` means the restricted read succeeded. A model-only identity, unassigned identity and unattended worker must neither discover nor use this route. With authorized disposable fixtures, verify A's revoked consent blocks reads and B remains functional. Discovery may persist for the revoked operator. A direct app connection cannot supply these observations. Follow [gateway setup](connection.md).

## Evaluate each nested action

Use [one item per inner operation](batch.json), up to 100. Keep one authoritative ledger on the trusted coordinator. Before a call, atomically claim the stable operation ID, canonical resource and chosen writer. Use the provider's idempotency support where available. Resolve aliases across routes first. Send writes individually. Never pass an outer response code as a batch result.

- Prefer Cloudflare for shared apps. Document a native exception for narrower access, required functionality or an unsupported portal operation. Use Composio through verified LiteLLM only when neither route supports the operation. A denial ends the operation across all routes.
- Bind `authorized` to the exact decision record, independent of the proposed `request`. Use the inner slug, tenant, caller, account, app, target, effect and stable ID. Use the same canonical route for the full operation. Compute `argumentsSha256` over the complete resolved argument object in a single trusted serializer, including revision and recipients. For Python, use `hashlib.sha256(json.dumps(args, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode()).hexdigest()`. Keep digests private.
- Set `enforced` only with proof the effective policy distinguishes inner actions. Check [action permissions](https://docs.composio.dev/docs/governance/action-permissions) and applicable [review decisions](https://docs.paperclip.ing/connectors/review-requests/). Record `allow` only with all current required approvals. A pending, stale or changed action needs a fresh decision. Withhold broad execution where enforcement is uncertain.
- Supply `prior` from the ledger. Null is valid only after proving a fresh operation. A confirmed result is `completed`. Keep completed items, respect denials, and resolve pending or timed-out items through authoritative readback by original operation ID. A readback contains the original request, match count and verified effect. Multiple matches require investigation. Only definitive provider evidence of absence after timeout can reach `retry_review`. This still requires a new review on that route. Never replay the batch. Only fresh `eligible` items may proceed subject to live policy.

## Measure guide retrieval

Use [nine distinct guides](guides.json). Pin each expected slug, source revision and SHA-256 of its canonical ordered steps. In separate clean sessions test explicit [skill lookup](https://docs.composio.dev/docs/skills), a natural [Connect search](https://docs.composio.dev/docs/composio-connect) and an unrelated request. Use null only for a measured miss. A title or slug alone cannot prove the steps or revision. Record unexpected matches under `unrelated`. Compare per-row results in input order. A natural miss uses verified explicit lookup. Missing exact retrieval or unrelated activation requires review. Count search matches separately from saved entries.
