## Why

The shared collector accepts parseable JSON from every 2xx response. Partial readback can authorize a write and an accepted but unfinished POST can inflate success counts.

## What Changes

Require HTTP 200 before interpreting lookup or export JSON. Exercise both failure modes and keep uncertain uploads pending.

## Impact

High priority for accurate delivery reports across Codex and OpenCode. No new state, permissions or live requests.
