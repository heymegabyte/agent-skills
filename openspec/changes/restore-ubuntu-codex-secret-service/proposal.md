# Restore Ubuntu Codex credential-service startup

The installed Ubuntu Codex launcher stalls when Nuxt MCP uses the default credential store. The existing Secret Service answers D-Bus ping and introspection, while default collection lookup and the collection property reach their timeouts. The Nuxt endpoint itself responds to initialization and discovery from the same host. A process-scoped file-backed store let the existing subscription complete an explicit RTK search, return all 10,906 raw bytes through full recall, and complete a separate read-only Nuxt MCP call. [Qualification evidence](../qualify-rtk-native-shell-interception/evidence.md)

The Codex integrator owns this high-priority qualification change. Restoring normal startup makes the currently registered Ubuntu profile usable for RTK canaries with its existing provider and MCP entries. The intervention depends on identifying the active desktop session and confirming custody of its keyring. Any action that can interrupt other credential consumers requires an approved change window and a recovery path for the existing session.

## Scope and acceptance

- Verify the owning desktop session and distinguish session locking, an interactive prompt, and a backing-store wait through bounded metadata checks.
- Repair the existing credential-service path through its owning session. Preserve credential storage, provider settings, the Nuxt endpoint, and MCP registrations.
- Verify the default collection alias and collection property respond within four seconds on the existing user bus. Check metadata only.
- Through the unmodified installed launcher and existing subscription, execute a read-only Nuxt MCP call and a model-issued RTK search with matching raw recovery. Retain sanitized receipts and independent parity evidence.
- Verify existing credential consumers after any session-level repair. A process-only file store is diagnostic evidence and does not establish default acceptance.
