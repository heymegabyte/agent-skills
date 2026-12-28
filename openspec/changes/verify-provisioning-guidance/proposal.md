## Why

Two provisioning guides exceed the 200-line instruction budget and disagree with the fleet policy about existing values, credentials in logs, deployment identities and recovery. A missing local copy gives no evidence that a live value is absent.

## What changes

Separate verified absence from unavailable metadata. Align the two guides around project-scoped authorization, redaction, recovery and least privilege. Replace stale administrative recipes and fixed rotation schedules with documented provider boundaries.

## Impact

Only documentation and local contract tests change. No account inspection, provisioning, storage or deployment is required.
