## Why

The importer silently drops failed posts and the enhancer hardcodes a client, evaluates source code and discards extra fields. Both require explicit platform billing contrary to the internal provider policy.

## What Changes

- Use the existing subscription launcher and a shared structured editor. Validate output before publication.
- Read projects relative to the caller. Preserve the entire selected dataset on failure and require explicit replacement when a new feed would remove existing posts.
- Integrate the feed, data and image contracts and test the offline npm distribution.
