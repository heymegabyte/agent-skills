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

The writer inventory confirms that the deployed OpenClaw CLI and the Paperclip Langfuse, Sentry, and PostHog handlers open the shared files for synchronous append. A file descriptor opened before an atomic rename can still append to the old inode. A complete fix must coordinate all active producers and both readers of the archive during cutover. Legacy rotators must be retired before introducing a new storage protocol.

The first source change removes fleet reconciliation's redundant live-spool compaction and routes archive rotation through the shared function. It resolves directory aliases before rotation so one invocation rotates each physical spool only once. A disposable fixture with three paths pointing to one directory and 505 receipts invoked the rotator once and retained rows 5 through 504 in a mode-0600 archive. This removes two competing code paths from reconciliation. Cross-process append safety and production synchronization remain open.

Archive publication now writes a flushed, owner-only temporary file on the same filesystem and renames it over the prior archive. Unexpected read errors abort rotation before any spool is cleared. A disposable Node fixture injected a partially written staging file and a failed publication rename in separate attempts. In both cases the prior archive and live spool were byte-identical and the retry published both rows once with mode 0600. This covers failures before publication. The remaining cutover must address the window after archive publication and before clearing the input, along with concurrent rotators and active appenders. Ubuntu's two checkout paths resolve to the same logs directory and the system healer timer is active, so production activation requires coordinating the scheduled reconciler.

Ubuntu's installed checkout now carries only the two published telemetry patches through `58826994`. The patch context matched and reverse application verified. The exact pre-update files and patch are retained in `telemetry-archive-rollback-19kZQE0H`. The deployment preflight initially queried the system service; the active scheduler is the user service. Its timestamp readback placed the patch between the 00:41:39 EST completion and the 00:43:33 EST start. That next scheduled invocation completed at 00:43:41 EST with systemd result success. The service's wrapper can suppress child errors, so this establishes scheduler continuity. Separately, all three CI fault-injection tests passed through the installed module against disposable files, and the existing live spools and archive were mode 0600. Hosted control-plane run [46584858847](https://github.com/heymegabyte/agent-skills/actions/runs/46584858847) passed. Concurrent append safety and a post-publication recovery protocol remain open.

The new shared RTK journal provides a transactional append and ordered read with a 500-receipt bound. Appending a receipt and evicting the oldest receipts commit together, removing the read-and-clear window from the journal path. The Ubuntu service Node 24.22.2 runtime and local Node and Bun each resolved `node:sqlite`. A disposable Node fixture verified 30 concurrently acknowledged appends, exact latest-500 retention, rejection of an invalid stream without changing committed rows, and mode 0600 under umask 000. The module is staged in source. Producer integration, historical JSONL migration, compatibility readers, and guarded activation remain open.

Paperclip's Langfuse, Sentry, and PostHog spool handlers now support the transactional journal when launched with `EMDASH_RTK_TELEMETRY_JOURNAL=1`. Langfuse health and status use the same backend and an empty health query does not create a journal. The default launch path still uses private JSONL. Disposable JSON-RPC subprocesses verified both modes and confirmed that the journal separates Langfuse results from the other streams. The opt-in is for qualification pending migration and gateway integration. Production flags were not changed.
