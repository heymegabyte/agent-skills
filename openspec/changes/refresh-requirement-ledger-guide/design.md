## Decisions

Use a named script path relative to a local npm installation. Use the real CLI to create and inspect a record so examples track current defaults. Distinguish active records, literal open status and forced exceptions.

## Verification

Run the examples in an isolated directory with a local copy of the CLI and a synthetic test. Exercise an empty ledger, missing acceptance, blocked work, forced closure, duplicates and writer contention. Compare exit codes, JSON fields and stored data with the CLI implementation.
