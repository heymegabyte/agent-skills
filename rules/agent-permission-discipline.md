---
last_reviewed: 2026-12-21
superseded_by: null
name: "agent-permission-discipline"
priority: 2
pack: "ai"
triggers:
  - "permission"
  - "temperature"
  - "agent frontmatter"
  - "bash allowlist"
paths:
  - "agents/**"
  - ".claude/agents/**"
---

# Agent Permission and Temperature Discipline

For each role, scope tool access and data visibility to its assignment. Verify what the client actually loads before relying on profile restrictions.

## Separate client controls

- **Claude Code** uses `tools` and `disallowedTools` for subagents. Field names are case-sensitive. A denial removes a tool even when the allowlist includes it.
- [Plugin subagents](https://code.claude.com/docs/en/sub-agents) ignore `permissionMode`, `hooks` and `mcpServers` in profile frontmatter. Check registration and permissions in the actual installation.
- Keep restrictions on commands and directories in supported [Claude permission settings](https://code.claude.com/docs/en/permissions). A skill's `allowed-tools` field cannot enforce a subagent's shell policy.
- [OpenCode permissions](https://opencode.ai/docs/permissions/) use ordered matching. Check the installed schema and effective configuration. Put broad rules before specific exceptions when the last matching rule wins.
- For other clients use their own sandbox and approval controls. Verify the intersection of parent permissions, role restrictions, credentials and server policy.

## Start with a narrow role

A Claude reviewer that reads local source can start with this example. Grant additional tools only when the assignment requires them.

```yaml
name: source-reviewer
description: Inspect source files and report defects with supporting paths.
model: sonnet
tools: Read, Glob, Grep
disallowedTools: Write, Edit, Bash, Agent
permissionMode: plan
maxTurns: 12
context: fork
```

- Removing editor tools leaves any granted shell, browser or remote mutation capabilities available. Scope those interfaces independently.
- Test commands can execute repository code. Use an isolated workspace, test identities and restricted network access for untrusted changes.
- Verify reviewers can obtain the required evidence. Keep production changes, financial actions and secret access with explicitly authorized owners.
- Bind each consequential action to the approved resource, operation and parameters. Keep denials in force across delegation and provider changes.

## Validate catalog changes

1. Run `node bin/validate-agents.mjs --json` and `python3 tests/agent-profiles.test.py` from the source checkout with Python and PyYAML available.
2. The validator rejects bypass mode, invalid permission declarations and missing required denials on protected roles. Use distinct tool names in a list or comma-separated string.
3. Diagnose local MCP registration warnings separately. Verify the client can discover the required server and the exact tool under the intended account.
4. Exercise a permitted task and a harmless denied operation in an isolated fixture. Check actual effects and audit records. Repeat after updates or fallback.
5. Preserve active user settings and the working configuration until the replacement passes. Document exceptions and recovery steps.

## Model settings and independent review

- Set temperature or effort only where supported by the chosen client and model. Lower randomness cannot guarantee identical results.
- Use deterministic assertions for reproducible checks. For high-impact decisions, have an independent reviewer inspect the same evidence and record disagreements.
- Follow [[agent-selection]], [[agent-provider-policy]] and [[opus-quota-fallback]] for assignment and fallback. Apply [[ai-agent-security]] at tool boundaries.
