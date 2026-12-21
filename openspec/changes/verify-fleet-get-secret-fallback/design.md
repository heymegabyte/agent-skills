# Verify the broker at its owning source

**Architect:** Codex
**Architect Role:** assigned

Use control-plane/FLEET.md and the installed fallback source as the contract. Exercise control-plane/configure-host.py install_links directly with a temporary home and isolated PATH. Run the executable through its installed link, with a fresh allowlist of child variables and a synthetic sibling provider. Do not execute the operator's broker or import a real provider. The provider records only a synthetic key in temporary storage. No test depends on a user's HOME, keychain, account, external services or actual configuration.

Test invalid and missing inputs, both silent presence flags, environment and owner-selected source priority, permission and format failures, the distinction between no configured provider and provider error, and preservation of an existing command or destination. The Python fallback writes values without the historical Node launcher's trailing newline. A configured provider failure must never silently substitute a stale local value.

This test is discovered by tests/run-catalog.mjs. Run it independently with python3 -B tests/fleet-get-secret.test.py. Only the local reader and its call sites in bin/fleet-get-secret.py change. Open each leaf once using POSIX O_NOFOLLOW and O_NONBLOCK, validate regular file, effective ownership contract and existing 0077 mask with fstat, then read through the same descriptor and close it even on exceptions. Nonblocking open prevents waiting for a writer on a FIFO. No symlink-following fallback on unavailable flags. The host owns the parent directories. This change does not attempt to constrain mount points or directory links.

A missing optional override list continues lookup. A missing implicit file yields the existing unavailable status. Missing selected files, dangling links, malformed input, unreadable entries and nonregular sources fail closed with status 3. Keep environment priority, configured-provider error handling, owner-only modes, existing whitespace handling and no new size limits. Use synthetic fixtures to stress descriptor replacement and invalid sources. Revert the script, tests and OpenSpec together if required.
