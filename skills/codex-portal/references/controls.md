# Codex deployment checks

Ordered by the risk of using the wrong workspace, routing an action twice or losing a change. Use the checks that apply to the current host. These instructions do not establish the live state of any account.

## Distribution and visibility

1. **Confirm the active Cloud task.** Match the workspace, selected environment and repository revision to the requested target. Record the commit and task link before making changes.
2. **Ship complete skill folders.** Put each `SKILL.md` and its relative references in `.agents/skills/<name>/` at the repository root. Check a clean checkout can open the last linked file without another repository.
3. **Trace project guidance.** Inspect `AGENTS.override.md` and `AGENTS.md` from root to working directory. Confirm the task can cite the effective integration rule and a project-specific test command.
4. **Eliminate ambiguous matches.** Inspect nested, personal and plugin sources for duplicate names. Select one source per workflow in this context. Confirm which copy the skill selector resolves before retiring any prior copy.
5. **Test automatic selection.** In a fresh session ask how to recover a missing Orca coordinator without mentioning a skill name, then request an unrelated edit. Expect the coordinator instructions only on the first task.
6. **Distribute beyond a checkout.** Package reviewed workflows in a skills-only plugin with `plugin.json` and `skills/`. Verify the installed plugin exposes every intended skill, including references, in a web chat without the repository.
7. **Use supported sync.** For authorized team rollout, an admin can import a reviewed GitHub marketplace under Admin → Plugins. Pin the pilot to a commit. For automatic updates, use a reviewed branch and verify the next daily sync reports the expected version.
8. **Separate access from installation.** Confirm availability, installed status, app enablement, and account authorization individually. A policy that merely makes a plugin available still requires installation.
9. **Check web eligibility.** Inspect the listing for Desktop only, especially after importing a plugin declaring MCP. Use a separately approved custom MCP connection for the web. Verify discovery in the target Cloud chat.
10. **Test a new environment version.** After authorized changes, verify the install script and Start skill, publish the reviewed version and start a new task. Compare its dependency versions and readiness result with the pilot.

Sources for 1–10 include [Cloud environments](https://learn.chatgpt.com/docs/environments/cloud-environments), [project instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [skills](https://learn.chatgpt.com/docs/build-skills), [packaging](https://developers.openai.com/plugins/build/plugins), [plugins](https://learn.chatgpt.com/docs/plugins) and [admin sync](https://learn.chatgpt.com/docs/enterprise/plugin-management).

## MCP and native connections

11. **Inventory before connecting.** Ask which tools are available in this chat without calling them. Compare the result with Plugins → Installed. Check again in a fresh Cloud chat if a recent addition is missing.
12. **Select the primary route.** Distinguish the configured Cloudflare MCP portal from the Cloudflare API server. Inspect the advertised tools. Only expect Cloudflare API Code Mode tools on a route that actually exposes them.
13. **Validate custom MCP transport.** Use Plugins → Add custom MCP server when permitted. Enter the exact approved HTTPS endpoint or select an authorized Secure MCP Tunnel. Check initialization, schema listing and a single safe read.
14. **Bind the intended tenant.** Authenticate through the portal and check the connected identity before account-specific calls. For Cloudflare API Code Mode use the discovered `whoami` tool and match a single account privately.
15. **Limit app reach.** Use the approved LiteLLM MCP server or group exposing Composio. Verify a discovery request returns the intended toolkit and connected account. Stop if unrelated tenants appear or scopes are missing.
16. **Prefer a native checkout for coding.** Use Codex Cloud's GitHub or GitLab repository connection for diffs and local tests. Add a native review integration only for a required review workflow. Verify a known revision without opening a PR.
17. **Preserve document fidelity.** Compare native Drive or equivalent app support for a specific document, comments, ranges or citations with what the approved gateway offers. Verify one permitted object ID before assigning the route.
18. **Check messaging boundaries.** Use a native Slack integration for authorized thread context when it preserves provenance. Verify the thread identity through a read. Leave sending and recurring notifications disabled unless requested.
19. **Refresh after schema changes.** For a custom server use Refresh on its Plugins connection. Check the changed input schema and retest the read in a new conversation. Published plugins follow their own review and version process.
20. **Exercise negative cases.** Try a read-only prompt with an intentionally omitted account selector on a multi-account fixture. Expect clarification or a blocked step, with no mutation. Test unsupported requests separately.

Sources for 11–20 include [plugin access](https://learn.chatgpt.com/docs/plugins), [connect and test](https://developers.openai.com/plugins/deploy/connect-chatgpt), [GitHub reviews](https://learn.chatgpt.com/docs/third-party/github), [Cloudflare API MCP](https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/) and [LiteLLM MCP](https://docs.litellm.ai/docs/mcp). Native candidates depend on the workspace catalog and task.

## Reliability and recovery

21. **Constrain command networking.** For shell calls add only the needed hosts when authorized. Verify the actual client can reach the intended service and preserve existing restrictions. A cloud plugin connection and a VM command can take different routes.
22. **Scope HTTPS secrets.** Use a Cloud network secret for a suitable HTTPS 443 command, scoped to the exact destination. Review domain changes caused by saving it and test the authorized request without printing the credential.
23. **Isolate personal access.** For shared Cloud environments use per-person vault values when appropriate. Check the request resolves to the current identity without putting the owner's credentials into the shared environment.
24. **Avoid local startup dependencies.** In trusted local Codex TOML, make optional servers non-required and use `url` plus OAuth or `bearer_token_env_var` for Streamable HTTP. Start with Orca unavailable in a test profile and verify unrelated tools remain usable.
25. **Limit local tool exposure.** Where supported set `enabled_tools` from discovered names and require prompts for sensitive operations. Check `/mcp` and verify that an excluded tool is absent. A general executor still requires operation-level controls upstream.
26. **Measure real readiness.** Time a read after cold startup and a second warm read. If a tool is merely cached, record it as unverified until a live result arrives. Tune local timeouts only from measured delays.
27. **Prevent parallel ownership.** Associate each delegated check with a Paperclip issue, distinct scope and responsible writer. When Orca is missing use available Codex agents or a serial checklist. Confirm no two workers plan to change the same target.
28. **Recover an uncertain write.** Inspect the target's current state or job ID after a timeout. Compare the expected change with the observed result and resume only unfinished work once prior execution is known.
29. **Keep review independent.** Have a separate reader verify the diff, tests and redaction before a handoff. Store the commit, checks and pending approvals locally or in the authorized issue. Verify no private content leaked into logs.
30. **Prove rollback.** Record previous plugin version, route and environment configuration before changes. Rehearse reverting a test revision in isolation, then confirm the previous skill resolves and its safe read succeeds.

Sources for 21–30 include [Cloud credentials and lifecycle](https://learn.chatgpt.com/docs/environments/cloud-environments), [MCP client settings](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) and [plugin evaluations](https://developers.openai.com/plugins/deploy/connect-chatgpt). Handoff and recovery checks are operating procedures for this stack.

## Cloud startup and local sign-in

In [workspace plugin management](https://help.openai.com/en/articles/20001504-importing-and-syncing-plugin-marketplaces-from-github), import the reviewed skills-only marketplace. Review the saved sync report for individual errors, stale versions and removed sources. Set **Installed** for the approved pilot roles. Preserve role exceptions. Check each required app and its permissions separately.

For an authorized [published environment](https://learn.chatgpt.com/docs/environments/cloud-environments), put this check in the Start skill alongside existing readiness instructions.

> Report the available Swarmlink plugin version and the source of its coordination skill if visible. List the expected connector and its available read operation. Leave unavailable items unverified. Do not call tools, install anything or change settings.

Republish only within scope. Compare a fresh Cloud task without a repository, an older task and an excluded test role. Verify the version in Plugins if absent from runtime metadata. Run the pinned read from the Swarmlink release procedure in a separate task. Excluded users should retain their prior access.

For an expired [local MCP sign-in](https://developers.openai.com/codex/mcp), inspect the approved HTTPS resource and issuer in provider settings. Match the registered redirect to the exact callback advertised for this client, including any callback ID. A loopback redirect needs the listener on the login browser's machine. For an approved proxied callback check ingress and listener ports independently. Never expose a loopback listener publicly. Use the supported host login flow privately. Keep callback URLs containing parameters, codes and credentials out of reports. Restart the client, verify the account and make one scoped read. Test revocation only with an authorized disposable grant. Reopen the client and confirm the protected read requires sign-in.
