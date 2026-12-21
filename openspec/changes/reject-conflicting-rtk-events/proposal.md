## Why

Repeated OpenCode event identities currently select the first payload even when later counters differ. The exported totals can depend on input order.

## What changes

- Keep exact replays idempotent and reject inconsistent parts and route data before returning metrics.
- Retain bounded fingerprints and sanitized errors.
