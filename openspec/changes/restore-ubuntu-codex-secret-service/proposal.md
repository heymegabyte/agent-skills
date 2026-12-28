# Restore Ubuntu Codex credential-service startup

The installed Ubuntu Codex launcher stalls when Nuxt MCP uses the default credential store. The existing Secret Service answers D-Bus ping and introspection, while default collection lookup and the collection property reach their timeouts. The Nuxt endpoint itself responds to initialization and discovery from the same host. A process-scoped file-backed store let the existing subscription complete an explicit RTK search, return all 10,906 raw bytes through full recall, and complete a separate read-only Nuxt MCP call. [Qualification evidence](../qualify-rtk-native-shell-interception/evidence.md)

The Codex integrator owns this high-priority qualification change. Restoring normal startup makes the currently registered Ubuntu profile usable for RTK canaries with its existing provider and MCP entries. The intervention depends on identifying the active desktop session and confirming custody of its keyring. Any action that can interrupt other credential consumers requires an approved change window and a recovery path for the existing session.

## Scope and acceptance

- Verify the owning desktop session and distinguish session locking, an interactive prompt, and a backing-store wait through bounded metadata checks.
- Repair the existing credential-service path through its owning session. Preserve credential storage, provider settings, the Nuxt endpoint, and MCP registrations.
- Verify the default collection alias and collection property respond within four seconds on the existing user bus. Check metadata only.
- Through the unmodified installed launcher and existing subscription, execute a read-only Nuxt MCP call and a model-issued RTK search with matching raw recovery. Retain sanitized receipts and independent parity evidence.
- Verify existing credential consumers after any session-level repair. A process-only file store is diagnostic evidence and does not establish default acceptance.

## Owning session readback

Ubuntu reports one active local Wayland user session for the credential-service owner, with `LockedHint=no`. The user bus reports acquired owners for Secret Service, GNOME Shell, and both GNOME keyring prompter names. The keyring daemon has user-bus and runtime-directory environment variables but lacks both display variables. These metadata observations rule out an absent user session or unregistered prompter as a sufficient explanation. They do not prove that a keyring collection is unlocked or that a prompt is visible. Session-level intervention remains gated on preserving other credential consumers.

The published RTK doctor now provides a bounded local readback through `--codex-runtime codex --codex-prompt-check`. At `4e964b96`, it rendered with the installed Mac profile. On Ubuntu it verified the RTK archive and detected Codex 0.160.1, then returned degraded and exit 1 for the prompt timeout. No process carrying the probe marker remained. [Hosted control-plane verification](https://github.com/heymegabyte/agent-skills/actions/runs/46571738098)

The installed Codex 0.160.1 also reproduces the credential-store dependency in `codex mcp list --json` without a model turn. The default configuration timed out after 18 seconds, and an explicit keyring setting timed out after 12 seconds. With the default store and only Nuxt disabled for that process, listing completed in 0.15 seconds and reported ten enabled stdio entries and one disabled HTTP entry. With the file store and all entries enabled, listing completed in 1.64 seconds and reported ten enabled stdio entries and one enabled HTTP entry. Both passing calls had empty stderr. All eleven rows reported the CLI auth status `unsupported`, so the list establishes configuration visibility and isolates the stall, while per-server runtime authorization still requires separate evidence. No configuration file or credential store was changed.
