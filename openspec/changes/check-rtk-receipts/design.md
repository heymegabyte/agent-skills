## Receipt boundaries

- Anchor log traversal at the configured root. Verify file metadata and digest before parsing a snapshot.
- Reject ambiguous JSON, duplicate traces and mismatched run selections before printing receipts.
- Preserve absent usage as null. Represent positive submillisecond spans at the minimum supported resolution.
