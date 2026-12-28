# Verify roster and adapter behavior

## Why

Five independent changes to the controller passed the original tests. The tests missed a merged argument, a removed status, a substituted Worker, an empty passing evaluation and a spool path mix-up.

## What Changes

- Verify invocation counts, argument boundaries and the complete supported status set.
- Check the deadline fixture starts and receives termination.
- Exercise local Worker behavior, wiki output, both spool totals and the offline evaluation contract.
- Keep every fixture under a disposable home, including hosts with a preferred production checkout.

## Impact

Only offline tests change. No production roster, host files, remote providers or deployment operations are required.
