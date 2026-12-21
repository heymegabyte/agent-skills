## Why

A redirect with a stale client ID or error query can pass after credential writes. Incorrect host inference can also send the probe to the wrong destination.

## What changes

Verify the provider and client in the first redirect. Bound host and credential inputs before provisioning and retain native sync exclusions.
