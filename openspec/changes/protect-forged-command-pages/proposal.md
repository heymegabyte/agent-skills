## Why

The cleanup command counts Markdown pages but recursively deletes the whole directory, including unrelated files. It follows linked skill paths and changes the guide before confirming the pages can be recovered.

## What Changes

- Default to read-only discovery. Require an explicit skill, local spec and external archive to apply.
- Reproduce the skill in temporary storage and compare all generated files before moving any source.
- Archive the original guide and directory, preserve frontmatter and record the retained operation inventory.

## Capabilities

### New Capabilities

- `protect-forged-command-pages` provides reversible single-skill command compaction.

## Impact

Checkout CLI and offline fixtures. Existing collapsed skills remain untouched. No live catalog migration or remote API call.
