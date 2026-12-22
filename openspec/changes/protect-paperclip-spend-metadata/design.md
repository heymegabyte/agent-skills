## Decisions

Keep the OpenCode plugin usable as one standalone module. Validate string inputs with the runtime JSON parser. Compare parsed member counts with structural separators outside quoted strings to catch duplicate decoded names. Reject nonfinite numbers and integer values outside the safe range.

Encode the merged object before deleting aliases. Escape non-ASCII UTF-16 code units so Fetch accepts the header and a JSON reader can recover the original text. Do not expose raw values or parser causes in diagnostics.

## Limits

Local request construction verifies serialization and merge precedence. It cannot establish persistence, gateway retention, billing accuracy or account authorization. Preserve the separate ledger verification procedure.
