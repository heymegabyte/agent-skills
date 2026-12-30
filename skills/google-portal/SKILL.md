---
name: google-portal
description: Sets up and checks Antigravity Web, Remote Agents, Gemini Apps skills and Connected Apps, and compatible local CLI configurations. Use for missing tools, skill transfers or Google agent handoffs. Skip ordinary Workspace edits.
triggers: ["Antigravity Web", "Antigravity Remote Agents", "Gemini Apps skills", "Gemini web app"]
---

<!-- budget: ~1000 -->

# Route a Google agent task

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

Identify the signed-in account, execution host and project first. Select the matching row. Keep each portal's configuration separate.

| Where the task runs | Bring the skills | Connect tools |
| --- | --- | --- |
| Antigravity Web → Remote Agents | Attach the authorized GitHub repository with committed `.agents/skills/<name>/SKILL.md` and references, or upload each skill folder in Plugins → Skills. | Check Plugins → Marketplace and Installed for the actual account. Test in a new conversation. |
| Antigravity Web → Remote Control | Check the paired host's workspace and active client. | Verify the tools on that machine. A local server needs its host online. |
| Gemini web app | Under Customize → Skills → Create → Upload, import one folder or ZIP per skill, with `SKILL.md` at its root. Review, Create, then check activation. | Use Customize → Connectors for supported Connected Apps. Skill scripts cannot make external requests. Do not rely on a repository import to register agents or tools. |
| Local Antigravity | Use `.agents/skills/` and `AGENTS.md` or `GEMINI.md`. | Inspect `.agents/mcp_config.json` or `~/.gemini/config/mcp_config.json`. A remote MCP entry uses `serverUrl`. |
| Gemini CLI where supported | Use `.agents/skills/`, `GEMINI.md` and `/skills list`. | For Streamable HTTP use `httpUrl` in `.gemini/settings.json`. Keep confirmation checks enabled. |

## Operate without duplicate actions

- Use the approved Cloudflare MCP route first. The Cloudflare partner plugin supplies the Cloudflare API and skills where available. Verify the connected account and capability. Avoid a second copy of the same endpoint. Use a native connector when it provides a required capability or narrower scope, otherwise use approved Composio tools from LiteLLM when present.
- If Gemini web lacks the required tool, prepare a minimal handoff with the target, evidence, scope, unresolved action and responsible owner. An available Connected App is useful only for actions it exposes. For a gateway operation use an authorized execution host with that tool.
- For Paperclip at swarml.ink, use `paperclip-coordination` and respect the active assignment. Verify the actual agent host with `orca-coordination`. **Orca Security** is a different product. Without the intended Orca, use independent read-only checks through an available native team or work serially. Keep one writer per target.
- Let the user complete sign-in privately. Preserve activity settings and existing restrictions. If a prior write is uncertain, reconcile the destination and the first job before retrying anywhere.

## Prove discovery

In a new chat, ask “How would you transfer one skill from Claude to Gemini and verify it without changing settings?” Check that this skill loads and identifies the correct archive layout. Repeat with an unrelated request to check accidental activation.

For setup or repair read [the ranked checks](references/controls.md). Report the surface, account type, skill source, actual tools used, last successful read and any remaining handoff. Keep private identities and responses out of shared artifacts.

Before import, [check eligibility and available slots](references/controls.md#account-and-capacity-checks). Remote Agent repository attachment and Marketplace OAuth require a personal account. Keep company tasks in the approved work account. Preserve existing Gemini activations and Drive permissions.

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
