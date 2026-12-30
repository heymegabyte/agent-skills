# Google portal deployment checks

These checks prioritize the web surfaces. Use the local entries only where the selected host runs that client. A published feature can still be unavailable for a particular account.

## Antigravity Web

1. **Locate the executing host.** In the active conversation distinguish Remote Agents from Remote Control. Confirm whether files come from attached Resources or a paired computer before selecting the source of skills or tools.
2. **Verify account eligibility.** Inspect the signed-in account type and Hosted remote agents policy. GitHub resources and OAuth Marketplace options can be restricted by plan. Confirm the desired control actually exists before proposing access.
3. **Pin the project context.** Check the attached GitHub repository, selected branch and checkout revision in a new remote conversation. Compare that revision with the reviewed skill package.
4. **Use repository discovery.** Commit one folder per skill directly below `.agents/skills/`. Verify its slash command and a linked reference both work on a fresh remote conversation. Local-only skill folders do not synchronize.
5. **Load account-wide skills.** Where repository attachment is unavailable or broader reuse is requested, upload individual folders via Plugins → Skills. Check each folder has a `SKILL.md`, at most 100 files and at most 2 MiB. Test in a second eligible project.
6. **Keep shared rules concise.** Check relevant `AGENTS.md` and `GEMINI.md` together. Remove contradictory routing rules from the proposed change. Ask the agent to state who may update the parent issue and which route takes precedence.
7. **Inspect Marketplace permissions.** Review the remote catalog and the Installed tab in the same account. Verify each selected plugin's publisher, required actions and sign-in status. Start a new conversation before retesting.
8. **Choose the Cloudflare integration deliberately.** The Cloudflare partner listing bundles platform skills and the API MCP. If selected, confirm it exposes the intended tool and account. Keep an existing governed Cloudflare gateway in place when required.
9. **Choose high-value native integrations.** Test GitHub for authorized PR and CI context, Drive or Docs for native document access, and Linear or Sentry for object-specific context only where needed. Verify one known object per selected app and preserve source links.
10. **Protect the remote environment.** Review the actual remote permission preset, which may default to Turbo. For review-sensitive work use Request Review where authorized. Confirm sensitive actions still require review in a non-mutating test.
11. **Limit project credentials.** Prefer host-scoped network secrets for eligible VM requests in Project Settings → Environment. Verify the target accepts a safe read. Confirm setup commands and repository files contain no credential values.
12. **Make setup reproducible.** Review `.agents/environment.json` install commands and optional terminal definitions before any project setup script. Rehearse in a fresh conversation. Avoid creating duplicate background processes or an unrequested PR.
13. **Align remote OAuth.** Where a remote MCP plugin requires registration, check its exact redirect URI, `https://antigravity.google.com/oauth/callback`. Remote Agents require dynamic registration or a pre-registered client. Verify authorization using an account-scoped read.
14. **Bound native parallel work.** If Orca is unavailable, use a permitted `/swarm` for independent checks or a serial checklist. Inspect the board for prior work. Keep one Paperclip owner, and reconcile unfinished actions before starting replacements.
15. **Preserve handoff evidence.** Capture the revision, read results and pending changes before leaving a remote workspace. Confirm the intended artifact is retrievable and the authorized recipient can use the issue link without credentials in the URL.

Sources for 1–15 include [Remote Agents](https://antigravity.google/docs/remote-agents/), [Remote Control](https://antigravity.google/docs/remote-control/), [skills](https://antigravity.google/docs/skills/), [rules](https://antigravity.google/docs/rules/), [Marketplace](https://antigravity.google/docs/marketplace/), [plugins](https://antigravity.google/docs/plugins/) and [remote OAuth](https://antigravity.google/docs/build-mcp-servers/).

## Gemini web app

16. **Check native Skills availability.** Open Customize → Skills in the intended account. Check for existing skills or migrated Gems before creating anything. Identify one canonical version of each workflow.
17. **Convert the archive layout.** Unpack a Claude skill or downloaded bundle. Create one separate ZIP per skill with `SKILL.md` at the root. Verify no extra wrapper, nested archive or unrelated package files remain.
18. **Validate the manifest.** Use a lowercase hyphenated name up to 64 characters, a specific description up to 1,024 characters, YAML delimiters and a nonempty body. Check the preview accurately reflects the instructions.
19. **Check upload eligibility.** Prepare only supported file types and references. Stay within 100 files, 100 MB total and 10 MB for the main skill. Check for hidden cache and binary files before import.
20. **Keep network calls out of scripts.** Use uploaded scripts only for supported offline processing. For external work, verify the capability exists as a Connected App or hand it to an authorized agent with the required MCP route. Test the unavailable route without issuing writes.
21. **Verify automatic selection.** After upload, review and select Create. Confirm the skill is active, then compare a matching prompt with explicit selection through `/` or `@` where shown. An unrelated prompt should leave it unused.
22. **Combine skills selectively.** Test a request that needs both account routing and a Paperclip handoff. Ask which skills were applied and verify the result identifies one owner and one pending action.
23. **Respect activity preferences.** Check Customize → Connectors and read each app's supported actions. Connected Apps can require Keep Activity while skills work without it. Preserve that setting and report the affected capability.
24. **Treat GitHub imports as snapshots.** When using Import code for analysis, record the source branch and revision. Check the current source independently before acting on a later change. Imported code is not synchronized.
25. **Maintain a release record.** For changes to reference files, upload the entire revised skill with references. Test one changed rule in a new chat, retain the previous archive, then check that only the intended release is active.

Sources for 16–25 include [managing skills](https://support.google.com/gemini/answer/17094296), [transfer requirements](https://support.google.com/gemini/answer/18977944), [writing skills](https://support.google.com/gemini/answer/17102773), [Connected Apps](https://support.google.com/gemini/answer/13695044), [Gems transition](https://support.google.com/gemini/answer/18560919) and [GitHub imports](https://support.google.com/gemini/answer/16176929).

## Paired computers and local clients

26. **Choose the supported CLI.** Confirm which of `agy` or `gemini` actually runs on the host. Google directs unpaid and Google One users to Antigravity CLI. Check the current client's skill list before changing configuration.
27. **Map transport fields correctly.** For Antigravity use `mcpServers` with `serverUrl` and optional `enabledTools` in `.agents/mcp_config.json`. Gemini CLI uses `httpUrl` and `includeTools` in `.gemini/settings.json`. Confirm discovery with the intended host's MCP manager.
28. **Keep sign-in local to the host.** For local Antigravity OAuth, check `https://antigravity.google/oauth-callback` where registration is required. Use its normal sign-in flow. If Orca supplies MCP settings, review its agent and workspace scope first, then check the fresh session for duplicates.
29. **Measure tool latency in the right units.** Antigravity uses `timeoutSeconds` while Gemini CLI uses `timeout` in milliseconds. Measure a known read and tune only the affected entry. Preserve prompts and avoid unlimited deadlines.
30. **Test a complete fallback path.** With Orca absent, verify the approved LiteLLM MCP route advertises the Composio operation, choose a known permitted read, and return only the necessary evidence to the Paperclip owner. If unavailable, retain a private draft and state the missing capability.

Sources for 26–30 include [Antigravity MCP](https://antigravity.google/docs/mcp/), [Cloudflare's Antigravity CLI guide](https://developers.cloudflare.com/agent-setup/antigravity-cli/), [Gemini CLI skills and availability](https://geminicli.com/docs/cli/skills/), [Gemini CLI MCP](https://geminicli.com/docs/tools/mcp-server/), [Orca host configuration](https://orca.dev/docs/agents/mcp-servers), and [LiteLLM MCP](https://docs.litellm.ai/docs/mcp). Routing, release and handoff checks are operating procedures for this stack.

## Account and capacity checks

[Remote Agents eligibility](https://antigravity.google/docs/remote-agents) varies by account. Personal Google accounts can attach GitHub repositories and use eligible OAuth Marketplace plugins. Gemini Team and supported Google Workspace pay-as-you-go accounts need administrator-enabled Hosted remote agents. Their remote sessions lack GitHub attachment and OAuth Marketplace integrations. Review the available skill upload controls. Gemini Enterprise requires a different approved execution host. Record unsupported combinations explicitly. Never move work to a personal account to bypass a restriction.

For a supported hosted plugin, verify the [provider's registration mode](https://antigravity.google/docs/build-plugins). If the provider allows only registered redirects, preserve the local callback and register the exact remote callback separately. Complete consent in the intended remote account, open a new conversation and run the pinned connector read. With a disposable grant and explicit authorization, revoke remote consent and verify an unauthenticated result in another fresh session. Check the local session independently.

Before activating the catalog in Gemini Apps, inventory existing activations, inactive copies and name conflicts. Review the [active limit](https://support.google.com/gemini/answer/18560919?hl=en) against the account's current limit. Use the Swarmlink offline capacity check for the 100-slot plan. With no existing catalog skills, 42 unrelated active entries leave space for all 58. Resolve conflicts before import. Preserve unrelated skills. Test explicit selection and an unlabelled prompt after each import.

For [Drive-backed sharing](https://knowledge.workspace.google.com/admin/generative-ai/gemini-app/turn-skill-sharing-on-or-off), use only authorized test principals and a disposable skill with synthetic reference text. Inspect inherited and direct permissions on both files. Check the recipient can read the intended marker and cannot read an unshared control. Remove only the temporary grants, then confirm the sample and its reference are unavailable from a fresh recipient session. Review group or inherited access if either still resolves. Do not attach private operating notes.
