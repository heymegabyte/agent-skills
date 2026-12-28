## Why

The graph loader checks one file and reopens its name for parsing. Replacement or growth can defeat the earlier ownership and size checks. Absolute paths can still contain unusable components.

## What changes

Read at most 16 KiB plus one overflow byte from the validated descriptor. Reject malformed configuration before registering a graph harness. Keep the independent CLI backend available.
