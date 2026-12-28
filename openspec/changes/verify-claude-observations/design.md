## Observation boundaries

- Use the writer's private directory checks, nonblocking shared locks and bounded snapshot reader. Never create storage during collection.
- Require unique JSON keys, strict UTF-8 and a consistent event type and byte count. Preserve valid adjacent records and optional trailing newlines.
- Keep failure and native persistence counters separate from measured provider usage. Test the adapter with its actual recovery dependency.
