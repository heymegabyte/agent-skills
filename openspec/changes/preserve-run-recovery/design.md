## Recovery model

- Reserve a private [SQLite](https://sqlite.org/lockingv3.html) sidecar with a bounded timeout. Process exit releases the reservation. Leave the file in place. Use one canonical path on a local filesystem.
- Preserve the legacy lock guard for pre-upgrade runs. Quiesce old writers before updating. Investigate an existing legacy lock before removing it.
- Verify the [serialized representation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) before writing a private temporary file. Flush the file, then [rename](https://pubs.opengroup.org/onlinepubs/9799919799/functions/rename.html) within its directory. A process crash can leave a private temporary file. No host power-loss guarantee is implied.
- Require the saved receipt and checkpoint histories to remain prefixes of an updated run. Compare [timestamps](https://www.rfc-editor.org/rfc/rfc3339.html) by instant. Reject cycles among known tasks while allowing forward references.
