# Preserve RTK telemetry during spool rotation

## Problem and evidence

The shared telemetry rotator and its duplicate in `bin/fleet-cr-sync.ts` read each active spool, write the bounded archive, and then truncate the active files. A producer can successfully append between the read and truncate. That receipt is missing from both the archive and the live spool. The same issue affects RTK run attribution during Langfuse outages, when the local archive is the only retained delivery evidence.

A disposable test run under Bun used the published shared rotator and injected one append immediately after the archive write returned. Rotation reported one flushed row. The union of archive and spool contained only the original row, although the second append completed successfully. The fixture used synthetic run IDs and no production files.

## Scope and priority

High priority for rollout evidence. One owner will cover both rotators and their active producers, including gateway and Paperclip append paths. Confirm the deployment revisions and compatibility between old and new writers. Use a shared rotation implementation where possible. Preserve the 500-row archive retention, owner-only files, and the existing fail-open model execution contract. Public Langfuse recovery is independent.

## Acceptance

- A deterministic append-during-rotation fixture preserves both the archived receipt and the later append.
- Concurrent rotation attempts preserve acknowledged receipts within the existing retention window and do not lose new appends or corrupt the archive.
- A failure between snapshot and archive publication leaves the snapshot recoverable. A retry does not duplicate already committed records.
- Captured output and command text remain absent from telemetry. New files retain mode 0600 under a permissive umask.
- Verify both callers and active producer behavior on a disposable host fixture before guarded production rollout. Preserve a compatible rollback and verify a fresh same-trace receipt afterward.
