## Why

A substring can masquerade as a clean advisory. Malformed output invalidates the enclosing JSON and two concurrent drifts count as one. Workflow lists miss new files. These defects affect every local verification.

## What changes

Read each advisory once, preserve valid evidence, distinguish failures from reported drift and discover both workflow extensions. Use private temporary output and consistent exit codes. Exercise the CLI in isolated checkouts and keep the reference examples executable.

## Impact

Keep 27 blocking checks and three advisory checks. Existing consumers can continue filtering on positive info_drift. The value now counts all affected sections. No workflow dispatch or provider operations.
