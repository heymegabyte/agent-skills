## Decisions

Use the same literal paths, original Git objects and environment isolation as the query client. Retain schema 3 because the index identity already incorporates document bytes. Pin the resolved workspace throughout the operation.

Validate the encoded receipt against the reader's 8192-byte maximum before staging. Reject duplicate JSON fields, failed shards and partial results even with a matching count. Keep compatibility with local responses that omit optional shard statistics. Require a single index action per submitted document.

## Limits

The endpoint is still responsible for reporting actual persistence. Failed refreshes may leave an unreferenced index. Keep the prior receipt on failure and do not delete existing indexes. No live service is required for the isolated checks.
