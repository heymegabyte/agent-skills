## Why

The final review accepted a revision present only in a different clone selected by inherited Git settings. Worker and materialization checks also use inherited settings. A replacement planner can submit noncanonical ownership paths to host approval.

## What Changes

- Bind Git verification to the explicit checkout at each pipeline boundary.
- Verify direct commit identities and actual ancestry independently of replacement objects.
- Apply one repository-relative ownership rule during planning, approval and scheduling.

## Impact

Legitimate linked workers retain their own checkout state. Ambiguous scope declarations and substituted Git evidence fail before they can authorize the next phase.
