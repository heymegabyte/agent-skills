## Why

The integrity gate searches numbered entry files and rules. Missing references in portable sources and submodules escape detection. A directory with a Markdown suffix currently passes the existence check.

## What Changes

- Inspect canonical sources and validate plain and linked reference paths against regular documents.
- Separate incomplete scans from broken pointers and distinguish external URLs from local guidance.

## Capabilities

### New Capabilities

- `verify-reference-pointers` covers source discovery, local targets and report status.

## Impact

The local gate retains advisory reporting and strict CI mode. The reference guide documents supported forms and limits.
