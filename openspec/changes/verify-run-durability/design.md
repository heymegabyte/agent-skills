## Design

Keep the dispatch identity, schema and receipt format stable. Validate evidence at checkpoint creation and on recovery.
A [length constraint](https://json-schema.org/understanding-json-schema/reference/string) alone accepts whitespace.

Retain the [SQLite reservation](https://www.sqlite.org/lang_transaction.html) during publication.
After flushing file contents and renaming, [sync the containing directory](https://man7.org/linux/man-pages/man2/fsync.2.html)
using [Node file descriptors](https://nodejs.org/api/fs.html#fsfsyncsyncfd) on POSIX hosts.
If this final step fails, the new snapshot may already be visible. Leave it intact and report uncertain durability.
Retrying the same save repeats the directory flush without publishing another snapshot.

Windows keeps the existing file flush and rename. The directory guarantee assumes an existing durable parent on a supporting filesystem.
Tests inject sync failures into temporary runs and do not simulate hardware power loss.
