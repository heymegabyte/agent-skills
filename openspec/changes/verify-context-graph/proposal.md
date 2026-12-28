# Verify graph requests before dispatch

Queries bypass the relative path guard used during observation. A blank baseline can also match an empty generation and trigger indexing. Reject both before invoking the graph provider and keep malformed CLI failures distinct from a missing index.
