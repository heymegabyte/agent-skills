## Why

The script counts recent logs recursively but clusters all top-level logs regardless of age. Empty scans omit JSON, paths become candidates and concurrent runs overwrite proposals.

## What changes

Filter once, rank recurring diagnostics and emit one consistent report. Use isolated review files and keep provider calls opt-in. Reuse the shared metadata helper and Python 3 standard library.
