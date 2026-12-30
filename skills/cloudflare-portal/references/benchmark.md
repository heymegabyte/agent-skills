# Compare portal Code Mode per client

Use [benchmark.py](../scripts/benchmark.py) to compare observed, approved **read-only** lookups on the primary portal. It reads CSV on standard input and emits JSON. It makes no calls and changes no settings. This comparison concerns [Cloudflare One MCP portal policy](https://developers.cloudflare.com/changelog/post/2026-07-30-mcp-portal-code-mode-policies/). Keep the direct Cloudflare API MCP out of these trials.

## Collect matched observations

1. Confirm that the current policy is `default_on` and that the client supports an approved [per-session opt-out](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/#code-mode). Keep the normal URL for the first condition. For the comparison only, use `?codemode=off` with the same portal URL in a separate session. Verify the effective mode through discovery. Stop if policy is enforced, mode is unclear or the client cannot preserve the query parameter. Never change an organization setting for this test.
2. Choose a small and a large catalog fixture already approved for the operator. Within each pair keep the task, expected result, model, client build, account, workspace, catalog revision, access rules, upstream grants and cache conditions fixed. Use opaque client and scope aliases. Change the scope alias whenever a control or identity differs. Alternate which mode runs first. Collect repeated pairs, ideally at least 20 per catalog so nearest-rank p95 can differ from the maximum.
3. Compare each result privately with the expected answer. Assign identical `result` aliases only to semantically identical outcomes. Compare effective policy with the approved expectation using [portal logs](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/mcp_portal_logs/) when available and upstream evidence where needed. Use `allow` or `deny` only for observed outcomes. A denial-only cohort cannot qualify a client. Do not request extra privileges for a test.
4. Record total input tokens from client usage, count all client-to-portal round trips including discovery and retries, and measure end-to-end elapsed milliseconds using the same timing boundary. Keep failures in the record. Never substitute zero for missing observations or discard an unmatched row. An incomplete measurement set cannot justify an exception. Exclude prompts, sensitive results, actual user IDs, credentials, raw logs and URLs.

## Run the comparison

From the skill directory run `python3 -B scripts/benchmark.py < observations.csv`. Use this exact header. The rows below are synthetic examples for checking the format.

```csv
client,pair,catalog,task,scope,operation,approved,portal_policy,mode,expected_policy,policy,correct,result,input_tokens,round_trips,latency_ms
demo-v1,p1,small,label,scope-a,read,true,default_on,default_on,allow,allow,true,answer-a,1800,3,730.2
demo-v1,p1,small,label,scope-a,read,true,default_on,off,allow,allow,true,answer-a,1500,2,701.1
demo-v1,p2,large,label,scope-b,read,true,default_on,off,allow,allow,true,answer-b,7300,2,950
demo-v1,p2,large,label,scope-b,read,true,default_on,default_on,allow,allow,true,answer-b,2400,3,930
```

Each client gets separate totals for tokens and round trips plus correct, allowed, denied and policy-matched counts. The report computes nearest-rank p95 separately by mode and catalog. Negative `off_minus_default` values favor opt-out. The synthetic example returns `retain_default` because large-catalog costs increase.

- `review_exception` requires every pair to match the expected policy, scope and correct result, at least one permitted lookup per catalog, and improvement in at least one metric without regression in either catalog. Review sample adequacy, variance and costs before requesting a client-specific exception. No result grants permission.
- `retain_default` keeps the normal URL when measurements tie or trade off. Recheck after a client, model, catalog or policy change.
- `blocked` returns exit 1 for a result, access or scope mismatch or missing successful allowed read. Investigate separately. Exit 2 means invalid input such as incomplete pairs or unsupported policy. Both normal comparison outcomes return exit 0.

Run [the synthetic tests](../scripts/test_benchmark.py) with `python3 -B scripts/test_benchmark.py`.
