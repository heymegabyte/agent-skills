# Portable release control plane

This directory contains the Node CLI used by the release commands in agent-skills. It resolves project information, proposes checks and verifies HTTP evidence. Release authority stays with the configured provider and project owner.

## Start in a target repository

1. Follow `commands/claude-bootstrap.md` from the reviewed agent-skills source. It describes the files to copy into the target project. Invoking the command requires a client that has discovered it.
2. Run the local checks below from the target root. Verify the Worker, environment and canonical host against the project record.
3. Use `/bootstrap-status` to identify missing capabilities. Keep production unverified until the public endpoint and intended user outcome are confirmed.

```bash
node .claude/control-plane/ccctl.mjs doctor
node .claude/control-plane/ccctl.mjs resolve
node .claude/control-plane/ccctl.mjs plan "update icon" --files public/icon.svg
```

## Contents and ownership

- `control-plane/ccctl.mjs` is standalone Node ESM. The central `sites.jsonc` registry is optional. Keep project facts in `.claude/site.json` when inference is insufficient.
- The eight command guides cover bootstrap, status, sync, shipping, deployment, small fixes, production verification and rollback. Use `/sync-claude` to compare reviewed versions and preserve project edits.
- The source also includes optional `agents/browser-operator.md` and `agents/resource-broker.md` profiles. Confirm their discovery and capabilities before use.
- See [architecture](ARCHITECTURE.md), [instruction policy](INSTRUCTION-POLICY.md) and [durable execution](DURABLE-EXECUTION.md) for decision boundaries, ownership and recovery.

## Local and hosted sessions

Inspect the actual environment for available project files, installed tools, trusted hooks, approved network destinations, provider connections and browser support. Test the portable copy in isolation. A desktop plugin or local login may be absent in a hosted session.

- Use the [client settings](https://code.claude.com/docs/en/settings) appropriate to the active environment. Keep permission grants narrow and review MCP server configuration before enabling it.
- Confirm repository access and build authority separately. When [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) owns publication, follow its deployment for the selected branch.
- For direct Cloudflare operations inject a scoped token and correct account through the approved secret store. Never commit values or copy local credentials into the bundle. Optional connectors require independent authorization.
- In version 1.2.0, doctor reports scoped token and account ID presence instead of the legacy credential pair. Check `authenticationVerified` before interpreting a report. The local diagnostic always leaves it false.
