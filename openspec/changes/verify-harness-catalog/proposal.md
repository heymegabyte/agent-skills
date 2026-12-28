# Verify the content behind generated skill inventories

## Why

An existing path can name an empty or unreadable instruction file. A generator that checks paths alone can report success while publishing unusable skills, references and standing rules.

## What Changes

- Require a nonblank skill body after the metadata.
- Check required rule and reference text before staging any companion manifest.
- Exercise both read-only checks and generation on isolated fixtures.

## Impact

No generated format changes. Metadata-only skills and unusable Markdown inputs now fail with the affected path.
