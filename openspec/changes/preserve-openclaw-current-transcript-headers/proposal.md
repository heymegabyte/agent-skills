# Preserve OpenClaw current transcript headers

## Problem and evidence

Paperclip Refactorer heartbeat `23d0bb99-0e74-434b-9d45-2390fbd5a750`
failed before model execution. Its reused SQLite window retained events
19–82 and lacked the session header. OpenClaw 2026.9.8 rejects missing
headers using the same error as legacy transcripts. Agent-scoped migration
dry run and validation each found zero targets. A new gateway session on
the same configured Ollama route completed, with zero Bash calls.

A read-only scan decoded compressed and uncompressed events in 696
distinct current session windows with saved events. It found 32 windows
without a header across 14 agents and zero with an older header. The
tracked Serene convergence script contains direct global transcript event
deletion, which can discard headers. The executed writer for these
specific windows has not been identified.

## Scope and owner

The Codex integrator owns high-priority recovery qualification and
prevention. Preserve originals, active sessions, and agent routes.
Determine the maintenance entry points that actually run on Ubuntu and
use the supported version-matched OpenClaw session operations.

## Acceptance

- Reproduce the runtime error on a disposable copy without exposing
  transcript content. Identify whether archival or backup data can restore
  complete windows and verify dry-run recovery before any production write.
- Prevent unsupported retention from truncating current windows. Verify
  that retention preserves headers, parent links, and index consistency
  on a mixed compressed/uncompressed fixture.
- Verify the Refactorer Paperclip wake with a recoverable session and one
  eligible model-issued command. Report separately any route that returns
  without calling Bash.

The supported archive tables contain zero matching Refactorer records.
The available OpenClaw backup archive contained no matching Refactorer
session database or legacy transcript. The source maintenance script now
leaves transcript retention and related indexes to the OpenClaw runtime.
An in-memory SQLite fixture reproduced header deletion with the previous
SQL and retained all 120 rows with the revised script. Bun bundled the
updated TypeScript. This prevention change does not recover missing rows
or establish which writer altered the affected production sessions.
