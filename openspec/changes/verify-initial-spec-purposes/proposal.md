## Why

OpenSpec 1.15 accepted the active changes, yet 377 projected specifications failed strict validation. Creating a capability without a purpose leaves a placeholder in the resulting document.

## What changes

- Describe each remaining new capability in its own delta, preserving all existing source text.
- Check active initial purposes independently of the CLI. Exclude archived changes and capabilities that already have a baseline.
- Verify the actual merged documents with OpenSpec and keep archive operations out of the working tree.
