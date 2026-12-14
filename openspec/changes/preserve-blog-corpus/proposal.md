## Why

The editor evaluated the exported array as JavaScript and serialized a fixed list of fields. Imported posts could fail without legacy content arrays or lose hero paths, heading levels and project metadata.

## What Changes

- Read the TypeScript export as literal data and require unique slugs.
- Accept existing block and paragraph formats. Preserve unrelated declarations and data.
- Emit new corpora using the importer’s TypeScript interfaces.
