# Transport decisions

- Apply [Langfuse masking](https://langfuse.com/docs/observability/features/masking) before
  transport or storage. Keep unknown failure details out of diagnostics.
- Use the [Cloud v4 endpoint](https://langfuse.com/integrations/native/opentelemetry).
  The [Cloud transition](https://langfuse.com/changelog/2026-08-17-langfuse-v4) does not establish
  which ingestion versions a self-hosted service supports.
- Validate [OTLP acknowledgments](https://opentelemetry.io/docs/specs/otlp/) separately from
  event-specific legacy acknowledgments. Never count a prompt fetch as trace delivery.
- Cap fetch and response parsing together using [abort signals](https://nodejs.org/api/globals.html)
  and a [deadline](https://nodejs.org/api/timers.html). Ignore late transport completion.
- Serialize cooperating replay processes with a [SQLite transaction](https://www.sqlite.org/lang_transaction.html).
  Keep [JSON Lines](https://jsonlines.org/) records arriving during network waits and malformed evidence.
  Preserve failed deliveries across restarts. A crash after server acceptance may still cause redelivery.
- Self-hosted default queues include a hash of the destination and project key. The old shared
  traces.jsonl remains untouched. Only select an explicit private spoolFilePath after confirming
  which project owns those records. Replays use a .replaying snapshot and a SQLite lock file.
- Treat masking as defense in depth. Do not supply arbitrary private free text. Transport deadlines
  bound network waits. Filesystem operations still depend on the local storage device.
