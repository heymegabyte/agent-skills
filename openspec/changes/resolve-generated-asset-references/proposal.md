## Why

The general asset check accepts files under the wrong directory, counts missing evidence as success and can overlook a broken resource when a tag has multiple source attributes.

## What Changes

Use the active HTML scanner, inspect local files and resolve URL references against the document or stylesheet. Distinguish external resources that require runtime verification.
