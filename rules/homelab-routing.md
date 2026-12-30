---
name: homelab-routing
priority: 1
pack: core
triggers: [homelab, Paperclip, LiteLLM, Authentik, browser automation, task containers]
---

# Homelab task routing

Treat this as intended state. Verify each service and permission before use.

## Identity and recovery

- Give every computer a unique short hostname and `<hostname>.megabyte.space`. Route remote desktops through Cloudflare Access with Google and an approved identity policy. Keep origins private.
- Use Access and short-lived SSH certificates for Coolify, Legion and Omen. Test allowed and denied identities and recovery access before changing sign-in.
- Use Authentik with Google upstream for compatible homelab apps across Proxmox, Legion, Omen, Zen, macOS, Home Assistant, HDMI sticks and phones. Retain app authorization and independent recovery.
- Keep periodic, changed-only allowlisted settings and restore instructions in the private FQDN repo. Exclude credentials, profiles and tokens. Restore secrets separately and rehearse recovery.

## Services and browser work

- Discover local tools via LiteLLM MCP. Prefer Cloudflare MCP for internet services, including linked Composio connectors. Check current account, tool grants, tenant and data scope.
- When unavailable, use an equivalent approved Cloudflare service or queue a retry with an idempotency key. Reconcile ambiguous writes first. Never bypass a denial or send private inputs to an unapproved provider.
- Apply [browser routing](browser-automation-routing.md) for UI work. Verify browse.tools MCP authorization and actual capability before dispatch. Report 401 separately from exhausted concurrency.
- Before substituting browse.tools in a Paperclip Browser-Use plugin, test configurable base URL, authentication, task/session lifecycle, errors, cancellation, artifacts and cleanup against the installed plugin.

## Work and billing

- Use Linear for intake. Paperclip owns execution and spend. Link only human-visible top-level work to Linear. Keep child work internal and deduplicate by immutable origin ID.
- Reference OpenSpec IDs and paths on each task and cite IDs in GitHub commits or PRs. Never mirror full prose or run four-way sync. Keep GitHub Issues intake disabled here.
- Before writes verify Access for LiteLLM, Coolify, Paperclip and SSH, browser authorization, issue visibility across pages, complete descriptions, repository matches, checklist retention and goal assignment. Stop affected writes on gaps.
- For each new task use an ephemeral Docker worker with a fresh repository clone as working directory, isolated Docker-in-Docker and project/environment-scoped Infisical variables at runtime. Never mount the host Docker socket.
- Include Codex, Claude, agy/Gemini, OpenCode, Chrome, Warp Terminal, jq, rg, ripgrep-all and Linuxbrew. Preserve work and proof before cleanup. Chrome installation grants no permission to run browser tasks on Legion.
- Configure each client at boot. Use one scoped virtual key or SSO token at llm.megabyte.space. Select OpenCode model `litellm/auto` with rotating DeepSeek upstreams. Keep upstream secrets on the proxy.
- Use gateway aliases `codex`, `claude`, `agy` only via supported adapters. Prefer authorized provider OAuth, then separately budgeted proxy API fallback on exhaustion. Never extract native CLI credentials. Keep desktop subscriptions separate.
- Verify `/v1/models` and a minimal real request per alias including `auto` before backfills. Test rotation on simulated quota, 429 and billing errors. Stop on missing routes or unauthorized spend. Never escalate local-only inputs.
