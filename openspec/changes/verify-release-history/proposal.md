# Tie changelog drafts to release history

## Why

A rolling date window can miss shipped changes or include earlier releases. The old parser dropped scoped and emoji-prefixed commits, duplicated some breaking entries and assumed a redesign changed the public API.

## What changes

Use an explicit ancestor range, preserve full identifiers and messages, and classify each change once. Keep unrecognized history visible for review. Separate qualification from publication and read back the exact tag.

## Impact

The release guide and local tests cover history interpretation. No registry write, announcement or production operation is required.
