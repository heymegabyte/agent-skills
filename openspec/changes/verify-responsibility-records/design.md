## Decisions

- Codex owns dispatch integrity. Validate the entire set before task mutation and preserve existing durable identifiers.
- Use a caller-resolved record map keyed by reference. Require digest references to match the payload digest. The caller must still verify evidence provenance.
- Bind explicit targets exactly as sets. For generic placeholders require a concrete destination. Reuse the repository's calendar-aware timestamp validator.
- Exercise invalid input, blocked duplicates, mismatched targets, replay and positive controls offline.
