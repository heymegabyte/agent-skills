---
last_reviewed: 2026-12-14
superseded_by: null
name: "uuid-version-discipline"
priority: 2
pack: "core"
triggers:
  - "uuid"
  - "ulid"
  - "id generation"
  - "record id"
  - "primary key"
  - "idempotency key"
paths:
  - "src/**"
  - "worker/**"
  - "template/utils/**"
---

# UUID Version Discipline

Choose the ID format when designing the schema. The public helpers live in `template/utils/idempotency.ts`.

## Decision table

| Use case | Format | Reason |
| --- | --- | --- |
| D1 primary key | UUIDv7 | Group new keys by approximate creation time |
| Analytics event ID | UUIDv7 | Keep event time in a separate field |
| Webhook event ID | Provider ID | Reuse the original ID on redelivery |
| New internal event or audit log ID | UUIDv7 | Preserve order within one generator |
| Session identifier | UUIDv4 | Avoid embedding the creation time |
| Provider idempotency key | UUIDv4 | Generate once and reuse on retries |
| R2 object name | UUIDv4 | Generate opaque names independently of upload time |
| ULID | Existing integrations only | Keep new schemas on the UUID helpers |

## UUIDv7 for new record IDs

- The first 48 bits carry Unix milliseconds. The helper uses a 12-bit counter and 62 random bits.
- Ordering holds within one module instance. Distinct isolates can issue IDs in either order in the same millisecond.
- Counter overflow advances logical time. Clock rollback can leave the timestamp ahead of wall time.
- Store canonical lowercase text for consistent lexical comparisons. Measure actual index behavior with representative data.

```ts
import { uuidv7, uuidv4 } from "./template/utils/idempotency.ts";

const recordId = uuidv7();
const idempotencyKey = uuidv4();
```

## UUIDv4 for opaque identifiers

- `uuidv4()` calls Web Crypto. UUIDs alone provide no access control.
- `generateIdempotencyKey()` retains its historical v7 default. Pass `{ format: "v4" }` for opaque keys.
- Reuse a key only for the same operation and payload. Follow the provider’s header syntax and retention policy.
- Workers KV can cache completed responses. Coordinate competing requests with a separate atomic mechanism.

## Validation

- `isUUIDv4(value)` and `isUUIDv7(value)` check hyphenated hexadecimal text, version and RFC variant.
- These checks accept uppercase or lowercase and establish syntax only. Use Zod 4 `z.uuidv4()` or `z.uuidv7()` at schema boundaries.

## D1 schema convention

```sql
CREATE TABLE payments (
  id TEXT PRIMARY KEY NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('now', 'subsec') * 1000 AS INTEGER))
);
```

- Supply the ID when inserting. Keep an explicit creation time for authoritative time queries.
- Preserve existing IDs and relationships. Document mixed formats during migration and validate both versions where necessary.

## Anti-patterns

- Using `Math.random()` for opaque IDs or relying on UUID order as a distributed clock.
- Generating a fresh ID for each retry or treating a cache miss as proof the operation never ran.
- Using version 7 when publishing the creation time would be inappropriate.

## See also

- [[zod-everywhere]] covers typed input validation.
- [[data-residency-by-default]] covers resource placement.
- [[idempotency-by-default]] covers retry safety.
