# Bind the replay to recorded inputs

## Context

The original integration preceded the final evidence and archive formatting. The archived ledger uses the normalized workflow at revision d9998618. The implementation revision remains b57f593c.

## Decisions

- Read the selected input once and compare its bytes with the corresponding Git blob at the full archive revision. Disable replacement objects as for the existing verification suites.
- Use the same recorded input paths for active and archived layouts. Leave unrelated review notes out of the replay.
- Reject a mismatch before returning a ledger. A passing reconstruction only reproduces prior observations.

## Limits

A local Git object proves historical contents. Current CI, provider access and registry status require separate evidence.
