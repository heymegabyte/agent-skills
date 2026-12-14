# Verify scoped graph hotspot evidence

## Why

A contradictory returned count or an invalid function row can produce a complete report. The optional TypeScript loader also depends on an absolute checkout and produces an unresolved import warning at package analysis time.

## What Changes

- Validate graph metrics, exact file scope, pagination and counts while preserving usable evidence in partial tables.
- Resolve TypeScript from the checkout or the specified compiler path and verify both modes.
- Exercise the graph calculations and source traversal independently.

## Impact

The CLI retains the existing report shape. Consumers can still review valid symbols when a graph response is incomplete.
