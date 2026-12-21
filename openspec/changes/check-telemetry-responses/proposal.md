## Why

Unrelated HTTP success pages can reset the circuit breaker. Unbounded response parsing and ambiguous prompt identities risk accepting malformed data during recovery.

## What changes

Bound Langfuse response decoding and validate health, trace and prompt evidence before accepting it.
