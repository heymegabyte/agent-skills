## Coordination and recovery

- A private SQLite sidecar grants a [write reservation](https://www.sqlite.org/lang_transaction.html) for synchronous filesystem work. Separate it from the journal so maintenance cannot accidentally opt a directory into journal mode.
- Use a bounded [busy timeout](https://nodejs.org/docs/latest-v24.x/api/sqlite.html). Closing the connection releases the lock on failure. Never remove or replace a lock file while clients are active.
- Under the lock, publish flushed private files by [rename](https://pubs.opengroup.org/onlinepubs/9799919799/functions/rename.html). An interruption between archive publication and cleanup may duplicate receipts. Preserve originals on failed publication.
- Upgrade all writers before running maintenance. Old writers bypass the reservation. Quiesce them and maintenance before capturing the immutable baseline for journal migration. Keep snapshots separate from live paths.
- Ship the journal helper with the npm client. The MCP runner remains source-only. Use isolated HOME fixtures for the full source layout.
