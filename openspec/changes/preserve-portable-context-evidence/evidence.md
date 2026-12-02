# Portable context evidence verification

A macOS arm64 source process used revision `1027cadc9882233054141d46e95a5f3715b50d31` to record a durable checkpoint for a synthetic Git commit and a Unicode CRLF diagnostic. The SSH transfer to Legion contained a Git bundle, serialized state, diagnostic bytes and the pinned verification code.

On Legion, direct resume rejected the source worktree root. Explicit rebinding with modified bytes rejected the SHA-256 mismatch. Rebinding with the original bytes succeeded, and resume verified the newly persisted state from disk. The test used a clean destination checkout of the same commit. Production task-runner handoff wiring and non-clean cross-platform checkouts still need verification.

A second handoff used the same commit with a staged file addition, a further unstaged edit, and an untracked CRLF file. The first attempt rejected the dirty fingerprint because macOS and Legion generated different patch prefixes for identical content. Pinning Git patch presentation in the fingerprint resolved the difference. After transferring the raw staged and unstaged patches and the untracked bytes, Legion rejected tampered evidence and resumed the rebound checkpoint successfully. Dirty checkpoints captured under the old patch presentation may need to be captured again.
