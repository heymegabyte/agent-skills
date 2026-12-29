# Which integration earns a native connection?

Start with primary portal discovery for shared tools. Compare the actual tenant, tool schema, resource scopes and provider fidelity with the native option. Change route only for a documented advantage under the same authorization. A failure or permission denial is never a reason to broaden access.

| Capability | Use native when | Verify with |
| --- | --- | --- |
| GitHub | Repository attachment, branch-aware diffs, code review or CI artifacts depend on the client integration | Compare repository full name and exact revision with GitHub. Check each app installation's repository selection. |
| Drive, Docs, Sheets and Slides | Preserving comments, formulas, sharing state, native export or document revisions matters | Inspect metadata and one known revision or range in the selected account. |
| Gmail, Calendar and Slack | Exact threads, drafts, availability or workspace-specific links matter | Read a known thread or event. Keep draft creation separate from sending. |
| Cloudflare API | The official interface provides schema search and account-scoped execution | Confirm the account and one authorized read. Avoid duplicate executors. |
| Paperclip | The installed agent contract owns checkout, run attribution or stage gates | Check the trusted wake or assistant connection and the actual company. |
| Sentry, Linear, Notion, PostHog | A native result supplies traces, issue references, page blocks or project context absent from the portal | Compare the same read-only fixture and tenant in each approved route. |
| Neon, Supabase, Vercel | An environment or branch preview requires a project-specific native surface | Verify branch, project and environment with metadata only. Do not grant production writes for discovery. |
| Browser and desktop | An account setting has no app API or the user requests direct UI verification | Check the active origin, account and final visible setting. Pause during private sign-in. |
| Composio | The managed LiteLLM route is already qualified | Keep it exclusive. A vendor's direct Composio listing does not establish equivalent identity or policy. |

Check native availability in the target account. A listing in another catalog proves nothing about licensing or policy here. Exclude lookalike services such as Orca Security. Do not enable generic command runners, billing, account administration or broad multi-tool grants for convenience. Compare namespaced tools after any addition. Record a rollback step before changing a working connection.

For a fresh environment read [Codex Cloud](https://learn.chatgpt.com/docs/environments/cloud-environments), [Claude connectors](https://code.claude.com/docs/en/mcp), [Antigravity Marketplace](https://antigravity.google/docs/marketplace/) and [Gemini Apps skills](https://support.google.com/gemini/answer/18977944). Availability varies by surface.

## Prepare a local configuration fragment

Use [the offline renderer](../scripts/client_config.py) from an extracted skill directory. It prints a fragment and reads no credentials. Run `python3 scripts/client_config.py codex` or replace the client name with `claude`, `gemini` or `antigravity`. The default includes only the approved interactive primary portal. Match existing records by URL before adding anything. Keep a copy of the current configuration, merge only a missing entry in the trusted client and keep existing confirmation controls. Remove only the added entry if authorization or discovery fails.

| Local client | Review destination |
| --- | --- |
| Codex | [config.toml](https://developers.openai.com/codex/mcp/) under the chosen configuration scope |
| Claude Code | [MCP project configuration](https://code.claude.com/docs/en/mcp) for a reviewed team route, or the private local scope for an operator |
| Gemini CLI | [settings.json](https://geminicli.com/docs/tools/mcp-server/) under the selected scope |
| Antigravity | [MCP settings](https://antigravity.google/docs/mcp/) in a trusted workspace |

Add `--paperclip` only after validating the Assistant MCP endpoint and OAuth flow. Add `--operator` only in a private Codex or Claude Code profile for a qualified operator after verifying server-side controls. A protected process environment binding named `SWARMLINK_OPERATOR_HEADER` must supply the complete gateway header value, including the Bearer prefix. Do not type secrets into commands or store them in a project. These references are deliberately omitted on clients without a verified header binding. Do not import local settings as cloud settings. Use the web portal's own account controls and verify a real read.
