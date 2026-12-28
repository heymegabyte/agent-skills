## Why

The runner imports the entire fleet secret directory for every adapter. The Gmail
paths also search unrelated account stores and allow overrides of the bearer destination.
The triage command can trash urgent payment or security mail and archive unrelated
threads without preview. HTTP and JSON-RPC failures can be counted as successes.

## What Changes

- Read private files only for the selected adapter and reject unsafe local secret sources.
- Share a bounded Gmail transport with explicit proxy credentials, request correlation
  and sanitized failures. Keep provider responses out of error output.
- Default to read-only review. Require a selected thread and revision for any single
  action, preserve unread status during archive and verify resulting labels.
- Exercise the process boundary using synthetic fixtures without accessing accounts.

## Impact

High priority for credential scope and mailbox integrity. The runner and inbox CLI
depend on the same local transport. Unattended invocations become previews.
Existing installations must supply an explicit Gmail proxy token.

## Additional evidence

The executor currently reports every session ID as completed and a nonexistent
hardcoded index as an empty catalog. It launches through a shell and inherits
the full environment. The driver also inherits the environment and can outlive
the wrapper. Keep the runner as the single owner of process lifecycle and use
the existing skill catalog implementation to answer local discovery requests.
