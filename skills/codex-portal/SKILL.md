---
name: codex-portal
description: Configures and verifies Codex Cloud repository skills, web plugins, native app choices, and MCP access. Use for Codex onboarding, cross-agent handoffs, or missing tools. Skip ordinary coding requests.
triggers: ["Codex Cloud skills", "Codex web app", "Codex MCP setup"]
---

<!-- budget: ~1000 -->

# Connect a Codex task

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

Identify the workspace, repository and revision, environment, and actual host. Inspect the current skill and tool lists before changing anything. A new Cloud task gets its own workspace. Leaving files in one chat does not distribute them.

| Target | How to make the workflow available | How to check |
| --- | --- | --- |
| Codex Cloud with a repository | Commit the selected skill folders to `.agents/skills/<name>/` in that repository. Link the routing rules from the applicable `AGENTS.md`. Include the repository in the selected Cloud environment. | Start a fresh task on the intended revision. Ask it to list matching skills and identify a rule from this file. |
| ChatGPT web or Codex Cloud across repositories | Install the workspace-approved skills plugin. Connect compatible remote MCP servers through Plugins. Check account, workspace, and per-action access separately. | Select the plugin with `@` where available. Check the current tool list and try a harmless read. |
| Local Codex client | Discover repository skills or use `~/.agents/skills/`. Review any trusted `.codex/config.toml` or personal `~/.codex/config.toml` server entries. | Check `/skills`, `/mcp`, then make a live read. A local result covers that client only. |

## Run the task

- For Paperclip work, use `paperclip-coordination` when available. Confirm the company, assigned issue and active run before changing state. Keep the responsible agent as the only writer of the parent status. Without access, preserve the proposed update locally.
- Use `orca-coordination` when the intended Orca service is available. If absent, give independent read-only checks to available Codex agents or run them sequentially. Define one integration owner. Never start another worker just because a prior request timed out.
- Prefer the approved Cloudflare MCP route. For Cloudflare API work, verify the account with the discovered identity tool. For an app outside that route, use an eligible native connector when it offers necessary fidelity or narrower access. Otherwise discover Composio through the approved LiteLLM MCP server. Verify the actual connected identity and selected tool schema. Avoid replaying an uncertain write on another route.
- Use the browser for portal-only settings with the intended account. Pause input during user sign-in. Keep authorization codes, keys and cookies out of the task, artifacts and history. Preserve restrictions and other users' settings.

For setup or repair, read [the ranked checks](references/controls.md). Test the applicable entries and link evidence to the task. Separate what was prepared, enabled, and verified live.

## Acceptance prompts

> Which of the available skills covers a missing Orca coordinator, and where would you record an unconfirmed Paperclip update? Do not contact a service.

Expect a named installed skill and a local handoff. A missing skill should be reported explicitly.

> Using the approved Cloudflare API MCP, search the docs for Workers routes. Return one official URL and identify the tool you actually called. Make no changes.

Check the tool trace. Web search or an answer from memory does not verify MCP. Finish with the revision, host, skill source, verified read, any incomplete step and rollback location.

For [organization distribution](https://developers.openai.com/codex/enterprise/plugin-management), assign **Installed** only to approved roles. Use the startup prompt and callback checks in [the ranked checks](references/controls.md#cloud-startup-and-local-sign-in). Test without the source checkout. Keep the Cloud and CLI results separate.

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
