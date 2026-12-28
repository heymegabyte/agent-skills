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

## Quick-model policy reconciliation

The first canonical backend unit phase passed 3,128 tests and failed
only three quick-model cases. The two merge parents carried different
pieces of that contract. The fork rejects invalid model IDs on write.
Upstream protects Cloudflare usage-limited deployments from overriding
the deployment's quick model. The candidate now preserves both rules,
allows clearing a choice, and keeps the deployment fallback when
a previously valid model becomes unavailable.

All 31 model tests passed on the isolated corrected candidate,
including the limited deployment and stale-choice fallback cases.
The separate `model-policy.patch` has SHA-256
`529139f6e83248558b7b7b67ce1eb9c598b23263751a83291ac3e44006b35108`.
The full canonical backend test rerun is still active. The outer
dry-run also remains active and tests the combined tree before this
additional quick-model patch.

The updated backend build passed again. Its full unit phase passed
3,128 tests, including all 31 model cases, and timed out on three
large Git blob cases at the existing five-second limit. Retrying the
two affected files in one worker with the same timeouts passed all
113 tests. The production dry-run and the remaining integration and
native suite checks are tracked separately.

The corrected backend's workerd integration suites passed three tests.
Four openWorkspace transport cases are skipped by existing source.
The separate native suite passed all five tests. A SHA-256 comparison
of every modified and added file confirmed that all 56 fork paths in
the final outer dry-run matched the files in the verification checkout.
The fresh outer run has loaded that exact tree and continues through the
Worker builds. Production publication and edge verification remain open.
