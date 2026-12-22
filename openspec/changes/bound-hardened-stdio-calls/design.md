## Decisions

Read MCP_STDIO_CALLS_PER_MINUTE once per server. Accept only canonical integers from 1 through 60000, bounding timestamp storage to 480000 bytes. Reject invalid settings on startup without reflecting their contents.

Use a monotonic clock and circular buffer of admitted timestamps. The oldest slot determines when one more call fits. Reserve synchronously before validation so concurrent requests and invalid tool attempts share the same budget. Rejections do not extend it.

## Boundaries

An operator can leave the setting absent. Process restarts reset the window and multiple processes have independent budgets. Upstream account quotas, concurrency and retry safety remain separate. Never replay requests automatically.
