# Align the authoring audit with routing

## Why

The audit read only legacy dependency lists, skipped unnumbered skills and mistook quoted YAML entries for literal identifiers.
A dependency cycle could appear as an empty graph and pass CI.

## What changes

- Read catalog metadata with the router and preserve the legacy list for older catalogs.
- Report invalid metadata, missing targets and cycles. Keep description and evaluation hints advisory.
- Support fixture catalogs through `--root` and preserve the dashboard report format.

## Impact

This high-priority local audit depends on Python 3 and PyYAML, already required by the routing and audit commands.
No skill files, routing choices or hosted services change.
