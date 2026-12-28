## Decision

Use a durable operation row as the work queue for a create-only example. A separate consumer may use queue messages as wakeups. The pending row remains discoverable if enqueue fails. Scope identity by tenant and actor with a unique key per intent. Compare the normalized payload to detect key reuse.

## Evidence and limits

- [HTTP 202](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/202) describes acceptance. Preserve pending state until the server reports completion.
- [Worker context](https://developers.cloudflare.com/workers/runtime-apis/context/) permits bounded deferred work. Await required writes.
- [Queue delivery](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) permits repeat deliveries. Commit side effects and state in one [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/).
- [Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) can resolve on HTTP errors. Reconcile uncertain responses per operation.

## Verification

Use SQLite transactions and Web API fixtures to check replay, isolation, conflicts, rollback and pending responses. Exercise missing credentials, denied access, infrastructure failure, optional dependency failure and stale data. Qualify actual D1, queue and browser behavior separately.
