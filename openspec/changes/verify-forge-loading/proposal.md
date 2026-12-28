## Why

The OpenAPI loader silently replaces invalid UTF-8 and can fall through to an unrelated parser when an installed module fails during initialization. Deno cannot analyze the loader and three computed test imports.

## What Changes

- Reject invalid input encoding before parsing and keep JSON independent of optional YAML support.
- Resolve the parser lazily and load generated CommonJS fixtures using their actual module format.
- Preserve configured local, Volta and npm global parser precedence and exercise fallback behavior offline.

## Impact

The change is limited to source loading, compiled client verification and catalog tests. It adds no production dependencies.

## Integration prerequisite

The current upstream packs include two paths absent from Git. The earlier engineering standards ledger identifies them as unpublished work. Remove the dangling declarations, retain every tracked rule and regenerate the catalog companions from the updated upstream sources. Do not include local account records.
