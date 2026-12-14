## Why

Running the RTK setup tests alone with isolated Python produced 15 import errors in 21 tests. Previous discovery order could conceal the missing control-plane import path. The probes could also inherit a developer profile or a different Git checkout.

## What Changes

- Supply a disposable home and explicit local imports. Block outbound Python socket connections and bound fixture commands.
- Exercise archive failures, conflicting activation, startup classification and delivery receipts with synthetic fixtures.

## Impact

Only the test harness changes. The production installer, active clients, network services and real profiles remain untouched. Committed bundle checks require the local Git history.
