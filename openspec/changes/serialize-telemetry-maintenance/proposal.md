## Why

The archive clears both legacy spools from an earlier snapshot, including files created during publication. Compaction overwrites concurrent appends. MCP adapter fixtures copy only part of the runtime.

## What Changes

- Coordinate legacy writers, maintenance and journal creation in each physical logs directory.
- Reject unsafe retention limits, publish compacted files atomically, preserve post-snapshot bytes and fail visibly on storage errors.
- Exercise both adapters, the MCP runner, migration and packaged maintenance with isolated storage.
