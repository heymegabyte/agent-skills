## Why

The prior stdin verification provides a concrete example of how a trusted host can give reviewers the exact check and the local source excerpts needed to interpret its observations.

## What Changes

Append one concise headed section to `control-plane/RUNTIME.md` explaining how the trusted host supplies the exact external check source and commit-qualified dependency excerpts through `reviewContext`. Use the prior stdin verification as the sole example and preserve every original byte.
