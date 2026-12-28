## Why

Three build guides prescribe incompatible UI stacks, duplicate session checks and pass unchecked document or table data into rendering and queries. The current team standard requires React 19 and shared theme.tools surfaces. Guidance must preserve editor, grid and moderation behavior while making the integration boundaries testable.

## What Changes

Replace the incompatible examples in rich-text-editor.md, data-tables.md and admin-dashboard.md. Verify all sections against primary references and local package exports. Exercise local data contracts and document runtime limits. This high priority change requires no application deployment or package modification.
