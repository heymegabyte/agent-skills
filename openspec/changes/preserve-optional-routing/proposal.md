## Why

The audit suggests 64 empty path lists as the only edit. Claude Code uses the same key to scope native rules. The shared router already treats omission as an empty list.

## What Changes

- Keep optional path fields absent unless an actual constraint exists in the matching source.
- Check the real catalog for unresolved additions and exercise the audit in the catalog suite.

## Impact

This refines the earlier frontmatter audit. Existing constraints remain intact and the audit stays read-only by default.
