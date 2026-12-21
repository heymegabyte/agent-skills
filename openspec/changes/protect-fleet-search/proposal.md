# Protect derived fleet search and evidence

## Why

- Markdown links can pull unrelated content into the fleet database. A missing database is created by a search and a failed first build can leave an empty schema.
- Fixed report temporary names and serialized-string substitution can redirect writes or miss escaped values. Ambiguous receipt fields can compromise the finalizer.

## What Changes

- Publish a complete private FTS snapshot after successful reads. Use read-only searches and skip linked, special and oversized sources.
- Redact structured values before serialization, use private unique report files and reject invalid receipt and graph inputs.

## Impact

- High priority for the local fleet controller. Preserve CLI output, repository ownership and the existing run contract. Exercise disposable homes and local Git fixtures.
