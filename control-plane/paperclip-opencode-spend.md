# Paperclip run attribution for OpenCode

Use OpenCode's native plugin loader for Paperclip-managed LiteLLM profiles. In the managed profile, append the pinned release's `file://` URL for `control-plane/paperclip-opencode-spend.mjs` to the existing `plugin` array. Preserve the other plugin entries. Validate the release on the installed OpenCode version before distributing the profile. OpenCode 1.18.35 passed a native Paperclip canary.

The hook uses the native `PAPERCLIP_RUN_ID` provided by the adapter. It has no effect outside Paperclip or on requests to other provider IDs. For LiteLLM, metadata is merged in provider, model, earlier request-hook, and Paperclip run-ID order. Treat the gateway metadata as an observability correlation and enforce authorization independently. Do not include credentials or restricted customer content in spend metadata.

Use the canonical lowercase `x-litellm-spend-logs-metadata` key in provider and model options for the managed profile. Case-insensitive duplicate SDK headers may have different behavior across runtime versions. Keep a copy of the prior profile and remove the plugin entry to roll back at a task boundary.

After installation, run a disposable task through the native Paperclip adapter. Verify the expected marker, zero exit, and exact UUID in LiteLLM spend logs. When testing existing provider or model metadata, verify that both survive in the raw spend row. Treat missing records as pending until the gateway flushes its spend logs. Check every matching row before aggregating cost.

## Verify the gateway ledger

After the logging interval, use the gateway's read-only ledger access.
On LiteLLM 1.106.6, the proxy places the parsed header under
`metadata.spend_logs_metadata`. The spend writer applies its metadata
retention policy before persistence. Use the exact run UUID and a
bounded UTC window from Paperclip. Compare both the row count and token
totals to the native run before interpreting the sum.

In an existing read-only `psql` session, set `run_id`, `started_utc`
and `finished_utc` to the run UUID and window bounds. Use timestamps
in UTC for LiteLLM's timezone-less `startTime`.

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';
SELECT count(*) AS matched_requests,
       sum(spend::numeric) AS recorded_usd,
       sum(prompt_tokens) AS gateway_prompt_tokens,
       sum(completion_tokens) AS gateway_completion_tokens
FROM "LiteLLM_SpendLogs"
WHERE "startTime" >= :'started_utc'::timestamp
  AND "startTime" <= :'finished_utc'::timestamp
  AND metadata->'spend_logs_metadata'->>'paperclip_run_id' = :'run_id';
ROLLBACK;
```

A zero row count leaves attribution unresolved. Check the effective
OpenCode plugin list, the launcher's child environment and the
gateway's retention policy before retrying inference. Compare native
prompt tokens including cache reads, and completion tokens including
reasoning, when reconciling historical rows without a run UUID.
