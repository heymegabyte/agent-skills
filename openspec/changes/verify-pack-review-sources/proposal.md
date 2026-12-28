## Why

The platform checker extracts rule names with a regular expression. It can accept a mismatched pack identity or an extra command helper. Release validation also follows linked helpers, category files and overlap decisions.

## What Changes

- Parse scoped policy packs through the shared declaration reader and compare the complete platform membership against the reviewed list.
- Require local regular review and member files. Keep legitimate overlap reviews optional and report expired decisions even during file enumeration.
- Exercise malformed declarations, redirects and stale decisions with isolated checkout fixtures.

## Impact

The change affects verification, package evidence and guidance. It preserves the router's ordering and excludes command helpers from prompts.
