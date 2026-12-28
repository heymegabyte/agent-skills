# Bind RTK setup to a verified release snapshot

## Why

- Installer and doctor both reopen an archive after checking it. The bytes subsequently selected can differ. Duplicate members are ambiguous.
- Staging compares a single link text before taking the activation lock. An indirect active link or another installer can defeat that check.

## What Changes

- Use bounded, verified archive bytes for extraction and provenance. Limit downloads and preserve existing cache entries.
- Protect the managed binary and the activation link together. Reject redirected release directories and ambiguous lock files.

## Impact

- High priority for local bootstrap and diagnostics. Keep both pinned manifests, offline support and the existing rollback interface. Use disposable prefixes for every test.
