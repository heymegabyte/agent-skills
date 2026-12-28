## Database evidence

- Run psql directly through Docker with startup files disabled, quiet output and stop-on-error. Keep issue content off the argument list.
- Encode untrusted text as UTF-8 hex on stdin and decode it in SQL. Keep status values and numeric limits constrained.
- Select exactly one company-scoped issue. Return its UUID, identifier, transition and comment ID when applicable.
- Apply a status change and optional comment in one PostgreSQL statement. Verify the response and surface uncertainty without automatic retries.

## Validation

- Exercise real stdio framing and a temporary Docker substitute. Cover missing rows, unrelated receipts and damaged output.
- Run generated statements in an isolated database and inject a comment constraint failure to verify rollback.
