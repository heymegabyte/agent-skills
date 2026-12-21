# Verify the shared fallback broker independently

**Architect:** Codex
**Architect Role:** assigned

Ubuntu's standalone broker test runs an Install Doctor zx snapshot under bare Node and expects the legacy fallback contract. The shared fallback remains in bin/fleet-get-secret.py. Its installer test in tests/configure-host.test.py creates an empty placeholder and does not exercise lookup semantics.

Verify the actual fallback and bootstrap link using a disposable home and synthetic provider. Preserve the existing broker when present. The implicit path previously followed symlinks, while the explicit path checked a file before reopening it. Make local reads in the shared Python fallback verify the same descriptor that supplies their contents. No installation, provider access, deployment, installer changes or changes to other brokers.
