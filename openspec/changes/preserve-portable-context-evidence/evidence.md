# Portable context evidence verification

A macOS arm64 source process used revision `1027cadc9882233054141d46e95a5f3715b50d31` to record a durable checkpoint for a synthetic Git commit and a Unicode CRLF diagnostic. The SSH transfer to Legion contained a Git bundle, serialized state, diagnostic bytes and the pinned verification code.

On Legion, direct resume rejected the source worktree root. Explicit rebinding with modified bytes rejected the SHA-256 mismatch. Rebinding with the original bytes succeeded, and resume verified the newly persisted state from disk. The test used a clean destination checkout of the same commit. Production task-runner handoff wiring and non-clean cross-platform checkouts still need verification.
