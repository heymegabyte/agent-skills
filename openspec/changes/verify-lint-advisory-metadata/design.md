## Evidence checks

The four local Bash producers use absolute paths, UTC timestamps with second precision and abbreviated Git object IDs or `unknown`. Check those formats before trusting the original bytes. This establishes syntax only. Consumers still verify the actual checkout and commit.

## Status checks

Validate any supplied counters against rows before resolving the Semgrep skip. Keep a contradictory but readable report for diagnosis. Invalid metadata produces a null payload. Advisory failure leaves the blocking result unchanged.
