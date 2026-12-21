---
description: Use /bootstrap-status to inspect local tooling, target resolution and available evidence of release access without changing the project.
argument-hint: "(no args)"
---

# /bootstrap-status

Report what the current session can prove. Keep this check read-only. Never print credential values, private URLs, raw environment dumps or unrestricted command output.

## Inspect local capabilities

- Run `node .claude/control-plane/ccctl.mjs doctor` from the project root. If missing, report the absent bundle and identify the reviewed source for `/claude-bootstrap`.
- Record CLI version, Node version, fetch availability and registry count. Starting with 1.2.0, `env.CLOUDFLARE_API_TOKEN` and `env.CLOUDFLARE_ACCOUNT_ID` indicate nonblank environment values. `authenticationVerified` remains false. Treat older output as unverified.
- Run `node .claude/control-plane/ccctl.mjs resolve`. Check the repository, Worker, production URL, DNS status, package manager and required scripts against the project. Report script names only. Inspect proposed commands without executing them.
- Inspect the active branch, revision and working tree. Use an installed Wrangler binary for version checks. Skip commands that would install packages, open a login or launch unreviewed servers.

## Distinguish identity from capability

- Check the active client's own identity status where available. Run internal CLI diagnostics through the approved subscription wrapper. Flag billing overrides by name only. Missing keys cannot establish subscription status.
- Check the selected release integration. For direct Cloudflare operations verify the intended account and target using authorized reads. Check required permissions independently. For Workers Builds verify the connected repository, branch and build configuration.
- For GitHub CLI check `gh auth status --hostname github.com` privately when relevant. Report access to the intended repository separately. Never request token output.
- Distinguish configured, authenticated and tested MCP connections. Check the browser path available in this session. Only inspect connectors required for the task.

## Report

| Area | Evidence |
| --- | --- |
| Runtime | CLI versions, installed components and missing dependencies |
| Identity | Verified account scope or unknown, billing warnings by name |
| Target | Repository, revision, Worker, environment and canonical host |
| Release | Selected provider, required permissions and unresolved checks |
| Verification | Browser availability, DNS state and recovery reference |

Use **ready to plan** when local resolution succeeds. Report **release access unverified** for missing or inconclusive evidence and **blocked** for a confirmed denial. State the first actionable gap. A successful doctor command alone cannot certify a deployment.
