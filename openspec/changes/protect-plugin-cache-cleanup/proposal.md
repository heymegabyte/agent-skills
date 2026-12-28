## Why

- A fixed disabled list and prefix search can remove active installations or unrelated directories. Unrecognized arguments currently enable removal.

## What Changes

- Default to preview and require explicit application. Retain all installed paths, including disabled plugins that may be re-enabled.
- Limit removal to old unregistered versions of an exact disabled plugin with matching manifest and stable inventory.
