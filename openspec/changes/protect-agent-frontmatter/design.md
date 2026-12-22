## Decisions

- Codex owns profile integrity. Use the repository's duplicate-rejecting YAML loader and value spans for the [Claude agent fields](https://code.claude.com/docs/en/sub-agents).
- Replace only selected YAML values. Preserve Markdown bytes, line endings, unrelated fields and existing comments outside the replaced values.
- Skip canonical sibling aliases, reject external links and do not infer a replacement for a missing plugin.
- Use same-directory atomic replacement per file after planning. Keep concurrent edits if detected. A filesystem error during publication can leave earlier completed files in place.
