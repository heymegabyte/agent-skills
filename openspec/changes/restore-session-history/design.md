## Design

- Preserve source order, UTC filtering and the shared metadata envelope. Keep the shell command and use Python 3.9 or newer for calendar validation, Markdown fences and JSON encoding.
- Resolve explicit paths from the caller. Otherwise use the current repository root. Never silently use the plugin history for another project.
- Accept dated entries, dated unreleased entries and plain summaries. Exclude examples inside fenced blocks.
- Check every dated heading against source text and Git history. Tag dates describe historical objects and do not prove publication.
