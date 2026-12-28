# Paperclip guarded upgrade

Paperclip promotion requires a pinned target, fresh digest-addressed backup,
successful scratch restore and migration, API/synchronization/accounting smoke
checks, and both application and data rollback references.

Read-only host inventory:

```sh
node bin/paperclip-upgrade.ts --host-inventory ubuntu.megabyte.space
```

The inventory is always `UNVERIFIED`: version and backup timestamps alone do not
prove restore, migration, smoke, or rollback readiness.

Rehearse a sanitized evidence fixture without touching the host:

```sh
node bin/paperclip-upgrade.ts --fixture /path/to/evidence.json
```

Only a `READY` plan whose digest matches the reviewed evidence can proceed to a
separate promotion operation. A `BLOCKED` plan must not mutate production. Never
use `latest`, lower database schema markers, restore in place, or delete the prior
application/data references during the rollback window.

## Host rehearsal result (2026-11-22)

- Current managed CLI: `2026.1005.0`.
- Candidate pinned tag: `2026.1117.0`.
- Latest local database dump inspected: `weekly-20261122-031717.dump`, 49,475,719 bytes.
- Result: `UNVERIFIED`; the dump was older than the two-hour freshness gate, so
  no scratch rehearsal or production promotion was attempted.
- Recovery action: create a fresh database backup, validate its digest, restore
  it into an isolated scratch database, and execute the staged adapter before a
  separate promotion command is authorized.
