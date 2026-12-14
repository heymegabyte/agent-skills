# Distinguish encoded markup from literal text

## Why

The old scanner rejects valid serialized HTML and silently skips direct export directories.

## What changes

The offline gate SHALL check parsed HTML text, accessible labels and application string literals and reject empty input.

## Impact

Update the distributed site generation tool and exercise it in standalone fixtures.
