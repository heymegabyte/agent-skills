## Review evidence

- Check array ownership before iterating. Keep the empty candidate list valid and require evidence for promotion.
- Reject coerced identifiers and timestamps while retaining historical revision-free snapshots and their digests.
- Write both state formats through an exclusive adjacent file, close before rename and remove only owned temporary files after failure.
