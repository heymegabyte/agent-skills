# Restore the Workshop backend release build

The Megabyte production dry-run passed its outer tests, frontend build,
and the earlier Worker build steps after both frozen workspaces were
installed. It stopped at `@gadgets/workshop-backend` on unchanged backend
and shared source at `c3973908`. The backend TypeScript stage reported
140 diagnostics. There are 109 in `user.ts`, 30 in `server.ts`, and
one in `admin-settings.ts`. The dominant categories are missing imports,
renamed Workspace API exports, and implementation signature drift.

This is the next high-priority release dependency for the scheduled
Megabyte RTK rollout. The backend change owner should reconcile the
current shared Workspace contract and the two merge parents. The
upstream parent contains missing types such as
`PendingDeviceHandoffRecord` and the Workspace error helpers. Reuse
the existing auth, handoff, account selection, and capability ownership
checks. Preserve provider routing and public RPC validation.

Acceptance requires a frozen backend build with zero diagnostics, the
existing backend tests and affected RPC and auth integration tests,
and the full outer production dry-run through all Wrangler steps.
Retain exact build evidence at the fork pin before publishing the
outer release. API and authorization behavior must be verified through
the existing entrypoints.

## Isolated backend build repair

The backend candidate restores the matching merge-parent imports and
uses the extracted user-storage module. The duplicate inline schema
omitted current auth handoff, unread, and notification records.
Only the fork's three existing opportunity and approval fields were
moved into the canonical schema, preserving names and defaults.
Model selection now checks the same current model resolver as chats.
The normal Worker and browser TypeScript build passed all four tasks.

The isolated `backend.patch` is retained in the existing Workshop
private artifact directory with SHA-256
`b2acb3ba5a3a5c89c29bf865adeaa7966a44f2917d88c4e592e47221e14d196c`.
A first direct test-script attempt reached a missing typed-storage
distribution on the clean checkout. The canonical Vite+ backend test
task builds that dependency, and its suite and the combined outer
production preflight are running. No production release has occurred.
