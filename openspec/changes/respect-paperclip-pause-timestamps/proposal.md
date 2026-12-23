# Respect independent pause timestamps before dispatch

## Why
Two scoped Paperclip rosters returned idle, ready CEOs with empty lifecycle holds and a non-null pause timestamp. An operator reading the previous handoff procedure could count them as available.

## What Changes
Codex owns paperclip-operations, its two generated mirrors and the handoff tests at 519f3a40. Check each pause indicator before dispatch and distinguish pressure evidence from failed monitoring. Timebox ten minutes. Preserve all existing authorization and routing constraints.
