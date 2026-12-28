## Why

Copying a numbered workflow can lose later instructions because the test repair prompt nests identical fences. A pipeline can hide a test failure. The cleanup and skill review prompts also recommend destructive actions without proof that a file is unused.

## What Changes

- Align the index with both numbered and specialized workflows.
- Preserve task scope and evidence requirements inside each copyable prompt.
- Check failure handling, release decisions, client discovery and cleanup safeguards.

## Impact

Only reusable Markdown instructions change. No shared client settings, release targets or live services are modified.
