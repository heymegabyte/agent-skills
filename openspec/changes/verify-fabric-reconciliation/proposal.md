# Verify agent fabric reconciliation

## Why

Existing routes receive another version on every run. The reconciler can publish a reduced graph when only half the configured model pair is available. Missing or conflicting portal identities, incomplete listings and unconfirmed writes can all produce misleading summaries.

## What Changes

- Compare the deployed version before proposing a replacement.
- Validate inventory, graph inputs and target identity before mutation.
- Distinguish unchanged resources, plans, confirmed changes, skipped inputs and incomplete operations.
- Cover the manifest and API paths using disposable local fixtures.

## Impact

The operator CLI continues to default to read-only discovery. Tests do not contact Cloudflare. The manifest remains a declaration of desired resources.
