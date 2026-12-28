## Why

The harness forwards a worker deadline while admission and endpoint setup can outlive the caller’s time budget. A late or malformed launcher result can also leave a successful terminal receipt despite rejection by the harness.

## What changes

Apply a shared cancellation signal to the whole attempt, validate time bounds before admission and check launch outcomes before returning them for receipt publication. Keep launch errors distinct from admission conflicts.
