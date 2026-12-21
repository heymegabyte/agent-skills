## Why

The coordinator applies slot limits only when deriving a capability snapshot. A configured roster or explicit list can bypass a zero limit. Roster selection also counts unavailable specialists before checking whether they can review.

## What Changes

- Apply host ceilings to all conference capability sources before selecting participants.
- Reconcile explicit capabilities with observed availability and require unique identities.
- Check high-risk coverage against actual assignments before starting research.

## Capabilities

### New Capabilities

- `enforce-conference-capacity` binds conference planning to host capacity and eligible reviewers.

## Impact

Hosts with contradictory inputs can see fewer review families or a preflight rejection. The conference lead policy and downstream worker limits remain unchanged.
