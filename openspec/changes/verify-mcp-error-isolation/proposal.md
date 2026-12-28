## Why

The offline scorer inspects the parsed text of a failed tool call. A second field can expose upstream diagnostics even when that text matches. A suite can also lose a throttling case without changing the number of suites.

## What Changes

- Check the full error result from each reviewed handler and exercise distinctive synthetic diagnostics.
- Require both rate limiting and a separate failed read for every provider variant. Align Stripe mocks with the documented error code.

## Impact

Only offline fixtures and the test harness change. No live requests or SDK protocol changes are required.
