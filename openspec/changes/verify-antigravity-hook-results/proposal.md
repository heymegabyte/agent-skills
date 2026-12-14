# Verify Antigravity lifecycle results

## Why

An event supplied through standard input alone defaulted to a tool call. Stop counts could leak between conversations or survive expiry, and a Git status substring could hide work from the completion check.

## What Changes

- Dispatch native event names while preserving explicit command aliases and valid tool decisions.
- Keep counters and completion reports local to the worktree and conversation. Validate expiry and counts on each access.
- Compare whole Git paths against transient files and verify outcomes in disposable repositories.

## Impact

This change covers the local hook and its regression tests. Existing conversationless invocations keep their filenames. No installation or provider call is required.
