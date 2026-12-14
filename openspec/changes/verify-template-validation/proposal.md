## Why

The utility validator checks arbitrary substrings. It rejects tested Node modules, counts comments as test evidence and silently accepts empty directories. The reference duplicates an older script that implements different checks.

## What changes

Use the bundled TypeScript parser to inspect executable syntax. Recognize guarded Vitest cases and standalone Node test callbacks that call imported utility exports. Verify examples adjacent to declarations and replace duplicated implementation guidance with the actual command. Add missing examples without changing utility behavior.
