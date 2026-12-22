## Decisions

Inspect symlink targets without reading them. Keep absent optional files distinct from dangling links. Open regular inputs in nonblocking mode where available, validate the opened descriptor and close it on read or decode failure.

Keep repair limited to existing, unshared regular files under the selected home. A link can supply matching guidance for a read-only audit. It cannot be repaired through the link.

## Limits

These checks do not lock the filesystem or prevent concurrent edits. Use disposable homes and bounded child processes to exercise failure paths without changing installed guidance.
