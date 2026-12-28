---
description: Use /claude-bootstrap to prepare a repository for portable release planning without changing permissions or deploying.
argument-hint: "[domain] (optional, defaults to the current project)"
---

# /claude-bootstrap

Prepare a project-owned copy of the release commands and CLI. Preserve local changes and existing permission policy.

## Inspect the project

1. Locate the reviewed agent-skills checkout and record its commit. Use the installed source when available. Inspect the target repository, existing commands, hooks and working tree.
2. From the project root run `node "$SOURCE/control-plane/ccctl.mjs" resolve` with `SOURCE` pointing to the reviewed checkout. Compare inferred facts with the project’s Wrangler and package configuration. Resolve conflicts before writing.
3. Retain existing `.claude/site.json` fields. Merge only confirmed missing facts. Use the following example for an owned domain awaiting DNS and replace the sample values. Omit unconfirmed aliases and alternate hosts.

```json
{
  "domain": "app.example.com",
  "prodUrl": "https://app.example.com",
  "dnsStatus": "pending",
  "healthPath": "/api/health"
}
```

## Install the portable bundle

- Copy `control-plane/ccctl.mjs` to `.claude/control-plane/ccctl.mjs` from the reviewed revision. Keep the central registry and machine-specific paths out of the project.
- Copy these files from `commands/` into `.claude/commands/` at the same revision.
  - `claude-bootstrap.md`, `bootstrap-status.md`, `sync-claude.md`, `ship.md`
  - `deploy.md`, `fast-fix.md`, `verify-production.md`, `rollback.md`
- Skip identical files. Reject linked destinations and nonregular files. For a differing existing file, establish ownership and follow `/sync-claude`. Preserve project-specific agents, instructions and settings.
- Keep hooks, plugins, MCP servers and permission grants separate. Review the minimum necessary access with the project owner. Never grant blanket shell access as part of installation.

## Verify portability

- In a temporary copy with only the project inputs and portable bundle, run `node .claude/control-plane/ccctl.mjs doctor` and `node .claude/control-plane/ccctl.mjs resolve`. Verify an empty registry and the expected Worker, production URL and script names.
- Run `node .claude/control-plane/ccctl.mjs plan "update icon" --files public/icon.svg`. Review the risk lane and cache plan. For pending DNS, leave production unverified.
- Repeat the installation check. A second pass should produce no diff. Report source revision, changed files, preserved conflicts and gaps identified by `/bootstrap-status`. Do not publish or change account configuration.
