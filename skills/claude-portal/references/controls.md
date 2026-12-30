# Claude Code web deployment checks

Run applicable checks in priority order. Each result needs direct evidence from the intended session. Keep secret values, private response bodies and sign-in screens out of evidence.

## Make skills available in the correct place

1. **Identify where the session executes.** Check the environment selector and whether this is a project thread, standard cloud session or Remote Control. Verify the expected repository and branch are actually present.
2. **Read the repository contract.** Put a short routing instruction in the appropriate `CLAUDE.md`. Check for conflicting imported or nested rules and ask a fresh session to explain the effective ownership rule.
3. **Commit complete project skills.** Keep `.claude/skills/<name>/SKILL.md` and its references together on the chosen revision. Check the skill is available from a clean cloud clone without files from the author's laptop.
4. **Load skills across repositories.** For a standalone account skill use a ZIP containing the named folder, with matching frontmatter. Verify activation under Customize → Skills, then ask a fresh cloud session to retrieve a specific reference.
5. **Bundle coordinated releases.** For a plugin upload, put exactly one `.claude-plugin/plugin.json` next to the parent of the skill directories, with `skills/` at the plugin root. Check the plugin page lists all intended skills and no unintended hooks or connectors.
6. **Automate approved team distribution.** An organization Owner can enable repository sync for a reviewed private GitHub marketplace and select access. Keep plugin paths relative to that repository. Test one version bump on the default branch and confirm the displayed version.
7. **Preserve the selected version.** Record plugin name, version, source revision and previous artifact before rollout. Never edit downloaded synchronized copies. Confirm the change survives a new cloud session.
8. **Resolve name collisions.** Compare account, project, nested and plugin sources. Invoke the intended namespaced plugin skill where supported and check the reference file it opens. Avoid shadowing bundled commands.
9. **Check project threads separately.** A project's cloud threads read the attached repositories' root instructions. Test skill discovery in a new thread, especially after a runner change. For missing repository skills use the approved account package or the runner's configured source.
10. **Test unattended visibility.** Inspect any existing scheduled task's repository, environment and included connectors. New schedules may include all connected services. Restrict a test to the needed read and verify its history before relying on unattended use.

Sources for 1–10 include [cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web), [skills and precedence](https://code.claude.com/docs/en/skills), [standalone skill ZIPs](https://claude.com/docs/skills/how-to), [plugin structure](https://claude.com/docs/plugins/build), [organization sync](https://claude.com/docs/plugins/org-sync), [projects](https://code.claude.com/docs/en/claude-projects) and [scheduled tasks](https://code.claude.com/docs/en/routines).

## Connect only the capabilities required

11. **Inspect the actual thread.** In the project thread's plus menu, check Connectors. A toggle there can also change the account default. Compare the selected set to the session's actual tool list before making adjustments.
12. **Keep Cloudflare primary.** Use the approved catalog connector or custom URL for the configured route. Confirm the advertised capability. On the Cloudflare API MCP server, test `docs` or `whoami` before invoking a scoped operation.
13. **Separate human and agent identities.** For a person using Paperclip's assistant connector, verify `paperclip_connection` and company scope if advertised. An agent run must use its governed tools and checkout contract. Stop on a conflicting assignment.
14. **Validate Composio through LiteLLM.** Confirm the connected MCP URL is the approved gateway and the actual alias exposes a discovery tool. Resolve a read schema and connected account before calling it. A direct Composio connection cannot verify this path.
15. **Choose a native repository path.** Use the Claude GitHub App for authorized clone, branch and project context. Check access against the selected repository. Enable PR automation only for explicitly requested repositories and triggers.
16. **Limit additional GitHub access.** If a connector is required only for issue or PR reads, check whether GitHub's remote MCP base endpoint with `X-MCP-Readonly` set to `true` fits. Verify available tools contain only the required reads.
17. **Preserve application-specific features.** For Drive documents, Slack threads or Calendar events, compare the native connector's supported object types, stable links and scopes to the gateway. Confirm one known object before choosing the route.
18. **Prefer individual sign-in.** For a custom remote connector, verify the HTTPS endpoint and use the supported OAuth flow where available. An organization API key can be shared across users. Verify each user's effective account privately.
19. **Distinguish network paths.** Personal cloud connectors travel through Anthropic's servers. Some shared environments require the connector host to be allowed explicitly. Check the environment policy and a live tool read independently from shell reachability.
20. **Limit credential exposure.** For eligible VM requests use a network secret scoped to one host. Check that unrelated requests remain unaffected and the application read works without printing the value. Use the connector's own authentication for connector calls.

Sources for 11–20 include [cloud environments](https://code.claude.com/docs/en/cloud-environments), [thread connectors](https://code.claude.com/docs/en/claude-projects), [custom connectors and GitHub](https://claude.com/docs/connectors/custom/add-unlisted), [connector catalog](https://claude.com/docs/connectors/directory), [Cloudflare MCP](https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/) and [LiteLLM MCP](https://docs.litellm.ai/docs/mcp).

## Resolve failures and protect state

21. **Review repository MCP before use.** In eligible single-repository sessions, `.mcp.json` entries can load without a project approval prompt. Inspect the diff for commands and destinations first. Prefer a vetted remote `mcpServers` entry with `type` equal to `http` and an explicit HTTPS `url`.
22. **Respect reduced configuration.** Project cloud threads skip repository MCP, permission rules, hooks and environment settings. Hosted sessions also ignore repository allow rules. Verify the actual capability and server-side policy in each session type.
23. **Check variable expansion safely.** A missing variable can stay literal and protected provider credentials can resolve to empty in MCP headers. Verify required settings are present without printing values. Use an independent narrowly scoped credential for the destination.
24. **Find a shadowed connector.** Compare server names and normalized endpoints across local, project, user, plugin and account sources on the running client. Check which definition won before modifying a duplicate. Compare tenant identity after the fix.
25. **Check partial tool lists.** If the session exposes fewer tools than advertised, inspect deny rules, overlong qualified names and UI-only visibility. Retest the intended read without weakening policy.
26. **Keep tool discovery efficient.** On an explicitly configured Claude Code model gateway verify deferred tool search works end to end. Repeated rejection of `defer_loading` or `tool_reference` needs gateway compatibility review. Avoid changing the model endpoint to repair an MCP-only connection.
27. **Handle asynchronous jobs once.** For supported background MCP tasks use the cloud connector's job tracker. Inspect status or the original destination after interruption. A timed-out session is insufficient evidence that the work failed.
28. **Bound worker delegation.** Match an existing Orca dispatch before creating work. If unavailable, assign permitted Claude subagents non-overlapping reads, or run serially. Verify only the authorized owner intends to update the Paperclip parent.
29. **Recover from cloud reclamation.** Before leaving a long session preserve the tested revision and evidence in approved durable storage. On resume, compare the checkout and remote task status before continuing a partial change.
30. **Verify rollback in a new thread.** Rehearse restoring the prior version or disabling only the test integration. Confirm the previous workflow still loads, the superseded tool is absent and no task or external write was duplicated.

Sources for 21–30 include [MCP scope, search, cache and tasks](https://code.claude.com/docs/en/mcp), [cloud configuration coverage](https://code.claude.com/docs/en/cloud-environments), [cloud session recovery](https://code.claude.com/docs/en/claude-code-on-the-web) and [plugin installation](https://code.claude.com/docs/en/plugins/install). Ownership and rollback checks are procedures for this deployment.

## Validate and sync an organization release

Use the [Claude Enterprise Plugins API](https://platform.claude.com/docs/en/manage-claude/plugins-api) only on an eligible organization. With a scoped reader holding `read:plugins`, list the intended marketplace and record its plugin IDs and served versions privately. A 403 leaves status unknown. Resolve the organization and scope before retrying.

After authorization to submit the reviewed artifact for validation, use `POST /v1/organizations/plugin_marketplaces/validate_archive` with a single multipart file named `archive` and the supported API version. A marketplace ZIP differs from an individual plugin upload. Keep credentials in the approved API client. Use the Swarmlink offline checker with `claude report.json`. Expect a valid manifest, one declared plugin and zero errors. Investigate every warning. Repeat the inventory read and verify validation created no plugin or served version.

For [organization sync](https://claude.com/docs/plugins/org-sync), use a private or internal GitHub marketplace repository. Keep plugin files under a relative source such as `./plugins/swarmlink`. Exclude executable directories, local servers and hooks. An authorized owner can select Sync automatically and enable the GitHub webhook. Record the previous version. Test an approved version bump on the default branch. Check the served version, then invoke the namespaced skill in a fresh project thread without the source repository.

Choose the intended account connector explicitly. Check the [cloud environment's connector policy](https://code.claude.com/docs/en/cloud-environments), especially allowed domains on restricted shared environments. Run the pinned read and confirm its tool trace. Keep manual uploads and Git sync separate. Recover a bad synced release by reverting its reviewed source and verifying a new thread.
