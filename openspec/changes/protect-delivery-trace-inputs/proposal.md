## Why

Isolated fixtures reproduced a successful query overwriting its own ledger both directly and through an output symlink. Duplicate ledger flags and a trailing output flag also returned success. A matching argument caused an imported module to emit a report.

## What Changes

Apply the existing entrypoint helper and strict command-specific options. Protect ledger, evidence, schema, scope and inventory inputs from report or bundle writes, including aliases. Keep standard output and ordinary valid workflows. Ensure invalid arguments fail before starting I/O. Keep diagnostics free of record contents.

## Impact

High priority data loss prevention. Verify against disposable files and links, preserve documented update behavior, and test invalid inputs with no partial writes or fallback to standard output. Inspect compiled bundle path handling separately. Avoid touching live ledgers.
