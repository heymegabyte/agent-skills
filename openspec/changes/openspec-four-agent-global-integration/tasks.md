# Tasks: OpenSpec Global Integration for the Four Agents

> Status: Codex owns this change through verification.

## 1. Inspect

- [x] 1.1 Confirm `openspec update` targets + current global config for claude/codex/gemini/opencode.

## 2. Implement

- [x] 2.1 Run/verify `openspec update` for the four agents (preserve project-specific config).
- [x] 2.2 Make `openspec init --tools claude,codex,gemini,opencode,agents` the bootstrap default where all integrations are approved.
- [x] 2.3 Fold the ownership invariant into OpenSpec proposal/spec/design/tasks templates + schema guidance.

## 3. Verify

- [x] 3.1 Fresh fixture project passes `openspec validate`; bootstrap includes the invariant; re-run is duplicate-free.

The installed profile uses custom workflows and both delivery formats. All four user instruction files contain one ownership block. The repository dry run printed a path diagnostic before its plan and flagged legacy files. No cleanup was performed. The isolated fixture verified the generated integrations and updates. See [design](design.md) for the repeatable check.
