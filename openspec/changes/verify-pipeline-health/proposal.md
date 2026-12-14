# Distinguish stalled jobs from unknown health

## Why

An empty age query cannot prove pipeline health. The old recovery example recommended unsafe direct changes.

## What changes

The pipeline check SHALL report stale, invalid, future and error rows without mutating operational data.

## Impact

Local tests exercise the published guide without touching a production environment.
