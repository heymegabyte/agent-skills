## Why

A missing optional tool could appear verified. After discovery, exit 127 still reported success. Failed fixtures retained a success note. A missing JSON helper could produce malformed output with a zero exit.

## What Changes

- Distinguish skipped fixture checks, drift and broken checks. Preserve advisory independence from blocking gates.
- Reject reports that claim clean despite drift or contradictory counts.
- Fail setup before running checks when required report helpers are unavailable.

## Impact

Machine consumers gain a skip status and info_skip count. Existing hard gate totals and the blocking exit retain their meaning.
