## Why

- Both enrollment commands persisted piped synthetic credentials when Python warned it could not suppress echo.
- Local import followed directory links. Interrupted Infisical setup could publish configuration without credentials.

## What Changes

- Require interactive hidden input, reject linked or unsafe destinations and preserve existing files.
- Validate the origin and publish complete owner-only files with the provider configuration last.
