## Context

The scheduler checks the frozen graph and worktree roots. The launcher translates verified inputs into provider-specific argument arrays. Runtime callers can supply values TypeScript would reject.

## Decisions

- Accept only the three local provider names already declared by this adapter. Reject invalid receipt strings and non-boolean enforcement flags.
- Require absolute checkout and worktree paths with no parent navigation. The host still verifies source provenance, access and containment.
- Keep a negative egress declaration valid for tasks that require no network allowlist. Preserve the kernel's independent readiness checks.
- Exercise canonical shell wrappers with temporary homes and mock binaries. Do not invoke real accounts or require live API keys.

## Verification

Check unsupported providers, invalid evidence, worktrees containing spaces and option-like text in task details. Run the existing scheduler tests to exercise budget, readiness, fallback and review behavior.
