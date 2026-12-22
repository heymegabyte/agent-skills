# Repo Philosophy Sync

## Trigger phrases

- "sync the repo"
- "update repo to match"
- "align repo with philosophy"
- "apply global rules to this project"

## When to use

A project is adopting shared engineering practices or a shared rule changed.

## When not to use

A narrow edit already has a clear local contract or the project explicitly opts out.

## Full reusable prompt

```text
Compare this repository with the applicable shared instructions. Identify the project root, branch, revision and local edits. Read the active client’s project instructions and scoped rules. Check the shared source at ~/.agentskills when available. Record missing sources without inferring their contents.

1. Identify the changed policy, its owner, scope and any project override. Resolve conflicts by actual instruction priority and applicability. Do not install another client's settings by default.
2. Inspect docs, manifests, scripts, tests and release configuration. Compare required behavior with executable evidence. Missing filenames alone do not establish drift.
3. Record each gap as blocker, actionable improvement, unresolved or intentional exception. Include the source requirement, observed behavior and exact path.
4. For authorized changes, give each independent change one owner through verification. Start with a failing check. Preserve local exceptions and unrelated edits. Keep GitHub Actions disabled by default.
5. Rerun affected checks, inspect the integrated diff and repeat the comparison. Report remaining gaps and approvals separately.
```

## Expected outputs

Requirement | Current evidence | Gap | Severity | Action | Verification

## Verification checklist

- [ ] Every change follows applicable policy and preserves documented exceptions.
- [ ] Affected checks and remaining gaps have revision-specific evidence.

## Related skills

- `repo-philosophy-sync`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
