# How to qualify a connection

## Operator route

- The consumer connects to the approved LiteLLM MCP gateway. An operator verifies the current server name through the authorized gateway catalog. When the installed version supports it, select only `/mcp/composio` on that gateway. A URL narrows discovery and does not grant access. Avoid pointing applications at the management API, model base or documentation MCP.
- The approved gateway registration targets [Composio Connect](https://docs.composio.dev/docs/composio-connect) at `https://connect.composio.dev/mcp` using per-person OAuth. It stays private to the approved operator group. No all-keys access. Keep Cloudflare as the separate primary portal for shared tools. Check the active record and effective grant even if the source registry is correct.
- Keep gateway authentication and upstream OAuth distinct. If the client supports it, supply the dedicated LiteLLM key through its protected header binding for `x-litellm-api-key`. Keep credentials out of URLs and shared files. If a web app only supports OAuth, require a verified, user-identifying OAuth flow for this gateway. A generic passthrough that loses the gateway caller cannot enforce that user's policy.
- Prove each layer independently. Confirm the operator sees the intended tools, an unrelated identity lacks this server, and a model-only identity has no MCP reach. Use only authorized test identities. Check upstream consent, then run one harmless metadata read against a known resource and verify the account. A discovery result alone cannot prove this. Record just outcome, scope, timestamp and evidence reference.
- If the registry and runtime disagree, fix the source through the approved operator workflow. Inspect its generated diff before applying. Do not replace a running gateway with an example configuration. Restore the previous specific record or client binding on regression, verify the prior read and recheck the negative case.

## Approval and session boundaries

An allowlist on a meta-tool can still expose many inner actions. Constrain the toolkits, exact actions, account and arguments at the layer that can see the real operation. If the active Connect deployment cannot enforce the necessary restriction, do not expose generic execution to unattended workers. Keep the worker on a dedicated, authorized read-only integration or return a draft.

Application-created sessions are a separate integration option. Bind one authenticated principal and tenant to a stable application user ID. Create a session with MCP enabled and a positive list of tools. Use the returned URL and headers only for their intended origin on the trusted backend. Never share that session as a global server. Session helpers and sandbox access have separate controls. Disable sandbox access if approvals have to cover every call. A pending input request requires a real decision and a resume against the same operation. Handle each member of a partially successful batch separately.

## Primary references

- [LiteLLM endpoint selection and tool names](https://docs.litellm.ai/docs/mcp_config_reference) and [permissions](https://docs.litellm.ai/docs/mcp_control)
- [OAuth options](https://docs.litellm.ai/docs/mcp_oauth) and [identity limits in passthrough](https://docs.litellm.ai/docs/mcp_oauth_passthrough)
- [Composio app identities](https://docs.composio.dev/docs/b2b-agents), [authentication](https://docs.composio.dev/docs/authentication) and [credential isolation](https://docs.composio.dev/docs/security/token-custody)
- [MCP sessions](https://docs.composio.dev/docs/sessions-via-mcp), [tool exposure](https://docs.composio.dev/docs/sessions/tool-access), [per-action controls](https://docs.composio.dev/docs/governance/action-permissions) and [approval limits](https://docs.composio.dev/docs/governance/approvals)
