# Verify costs, routing and retrieval

Use the [offline checker](../scripts/audit.py) from this skill directory with Python 3.10 or newer and a system time zone database. It reads one redacted JSON document. It has no provider connections, grants or budget controls. A passing result applies only to the supplied observations. Never record credentials, prompt bodies, model reasoning, personal information or raw tool results. Keep any private join table in its authorized system.

## Run a check

Use a synthetic example to see the exact fields. Replace the example with observed records for the actual audit. Choose one of `settle`, `trace`, `recovery`, `outage`, `routing` or `retrieval`. Exit status 0 means the supplied checks passed, 1 requires investigation and 2 indicates an input problem. Never use a passing sample as evidence of deployed behavior.

```sh
python3 -B scripts/test_audit.py --example settle
python3 -B scripts/audit.py settle private-day.json
python3 -B -m unittest discover -s scripts -p 'test_audit.py'
```

Use opaque local labels for tasks, pools and events. Do not place private observation files in the skill folder or a repository. Use integer millionths of one currency unit for all `micros` amounts and integer milliseconds for `ms`. Keep currencies independent. Match the provider's precision and resolve invoice adjustments separately before calculating totals.

## Rebuild one settled service day

Use `settle` to reconcile [LiteLLM spend](https://docs.litellm.ai/docs/proxy/cost_tracking), [paid tool calls](https://docs.litellm.ai/docs/mcp_cost) and [Paperclip costs](https://docs.paperclip.ing/reference/api/costs/) against actual provider totals. Choose a single day and IANA billing zone. Run separately for different billing calendars. Only mark the day settled after reconciling late charges. Group shared billing pools once and give distinct pools separate provider aliases.

- Enter each actual charge once, with a unique provider event ID, the task ID, stage, currency, event time and posting time. A retry or fallback gets its own event under the original task. Avoid counting both a tool estimate and its settled invoice. Use null for an unposted charge's posting time.
- Supply `metered` with an observed amount. For subscription usage and missing price evidence use `subscription` or `unknown` with a null amount. Never estimate a subscription's per-call spend from an allowance. Supply independently confirmed totals for each account, including a zero metered total only when verified.
- The signed difference equals known metered charges less the provider total. Check delayed posting, time zone, unobserved calls, duplicate receipts, credits and rounding before accepting a mismatch. The denominator is the number of distinct completed tasks in the same cohort. Failed attempts still cost money. The reported rate is each provider's contribution to metered cost per completed task. Do not generalize a partial account rate to all providers.

## Keep reset schedules independent

For each provider and proxy balance separately, retain the observed window, billing time zone, stored next boundary, latest verified balance, reservations and credit expiry. Run [check_reset.py](../scripts/check_reset.py) against three consecutive recorded boundaries. Fixed windows are exactly 720 elapsed hours. Calendar mode checks the first local midnight of successive months. Other anchors, rolling balances and missing records require the provider's own evidence. Never infer available credit from passing dates or a proxy rollover.

```sh
python3 -B scripts/check_reset.py --mode calendar --zone America/New_York 2027-02-01T05:00Z 2027-03-01T05:00Z 2027-04-01T04:00Z
python3 -B scripts/check_reset.py --mode fixed 2027-01-31T00:00Z 2027-03-02T00:00Z 2027-04-01T00:00Z
```

Check [the deployed reset implementation](https://docs.litellm.ai/docs/proxy/budget_reset_and_tz) before interpreting `30d`. Month length and daylight saving changes can both affect elapsed hours.

## Follow a task and its fallback

Use `trace` for a synthetic task spanning the primary portal. Require the Paperclip run, Orca dispatch if used, proxy request, [Cloudflare event](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/mcp_portal_logs/) and one independently verified outcome. Each event carries an opaque task reference propagated directly or mapped by a trusted client record. Set `link` to `timing` and `task` to null for a suspected time match. Timing cannot close a missing connection. Set `orca` false for a confirmed serial run. A standalone Composio request through LiteLLM does not produce a primary portal event. Never route it through Cloudflare to fill a gap.

Use `recovery` for the specific Paperclip two-turn rejection case. In an isolated fixture, record one synthetic tool effect, a rejected follow-up due to missing prior reasoning and one approved non-thinking continuation of the same tool result. Match the effective group and serving models from [the proxy response](https://docs.litellm.ai/docs/proxy/response_headers) to a preapproved [fallback policy](https://docs.litellm.ai/docs/proxy/reliability). Include the initial request in the cap of three. Additional tool effects, wakes or unapproved destinations fail. If no continuation is authorized, preserve the pending task without retrying.

The source repository also includes `node --test tests/deepseek-proxy.test.mjs`. This loopback test exercises rejection without the adapter and successful multi-turn continuation with it. Run it separately. A passing adapter test alone cannot verify the deployed router.

## Check an accounting failure

For `outage`, verify [fail_closed_budget_enforcement](https://docs.litellm.ai/docs/proxy/fail_closed_budgets) exists and is enabled for an isolated protected test route. Use a simulated provider and controlled store failures in staging. Check ordinary success, then unavailable spend sources, an independent healthy control and recovery. The protected request must be blocked for the recorded budget reason, with zero provider attempts, fallback attempts and charges. Verify the separate control has its own working budget authority. Compare latency and inspect recovery before proposing any wider change. Never disable production accounting for a test.

## Compare candidate behavior

For `routing`, use the same blinded fixes, reviews and incidents for both arms. Include the effective serving model, classifier charge, timeout, and all other costs such as solver, fallback, retries and paid tools. Never record missing cost as zero. For explicit requests supply the approved resolved model name and keep it unchanged. The candidate must preserve accepted cases, satisfy the preset cost ceiling and either improve acceptance or reduce total cost. Inspect timeout rates and rare incident failures before promotion. Keep appropriate escalation where it prevents a failure. See [automatic routing](https://docs.litellm.ai/docs/proxy/auto_routing).

For `retrieval`, first verify [skill API support](https://docs.litellm.ai/docs/skills), [gateway visibility](https://docs.litellm.ai/docs/skills_gateway) and private embedding approval. Use held-out paraphrases, exact names and denied examples. Record the full ordered result labels against each test identity's allowed set. Exposure anywhere in either result list fails the check. Preserve exact first results. The candidate must improve the fraction of paraphrases finding their expected skill among the first three, within the preset 95th-percentile latency and total spend limits. Keep the approved private exact lookup available. A passing comparison never authorizes publication or expansion of access.
