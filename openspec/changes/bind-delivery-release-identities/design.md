# Release identity checks

## Context

Compilation seeds the release package from task packages and creates one pending consumer per task. The historical SDK task declares repository-local scope. The actual publication identifies the SDK.

## Decisions

- Match published names exactly against concrete task packages. Require a concrete name when only repository-local scope is available.
- Compare updates against known consumers before replacing the observation. Resolve the generated pending consumer once the recipient becomes known.
- Permit additions and reordering. Reject dropped recipients without mutating the prior ledger. Revise the original scope to remove an obligation.

## Limits

Offline reconciliation cannot establish registry integrity or independently verify a consumer installation. Preserve existing checks for digests, versions, receipts and commits.
