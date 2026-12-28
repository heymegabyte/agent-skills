---
priority: 3
pack: "infra"
triggers: ["fleet secret handling", "fleet-secret-handling", "persistent agent host secrets"]
# Routing metadata only. Separate persistent host operations from product provisioning.
---
# Secrets on persistent agent hosts

Never commit secrets or host enrollment data to Git. Applies to local OpenClaw/native CLI execution, including the primary Ubuntu VM. This host policy overrides legacy assumptions about macOS/chezmoi paths and bulk credential discovery. Cloudflare-hosted application secret bindings remain a separate deployment concern.

- Use the existing `get-secret` interface and machine profile. `get-secret --exists NAME` checks availability without printing. Resolve values inside the consuming process. Preserve the existing broker and keep machine authentication material in protected host configuration.
- Bind each `heymegabyte/<fqdn>` repository to the Infisical project for `<fqdn>`. Use the project's verified environment slug and secret path, and preserve existing consumers when migrating a binding. The workstation belongs to `macos.megabyte.space`. Give GitHub Actions a repository-bound OIDC identity with access limited to its project's required environment and paths.
- Treat an operator-supplied key intended for this estate as a request to save it. Store authorized reusable credentials supplied by the operator or generated during work directly in the owning Infisical project, using its verified environment and path. Use the existing consumer variable name where applicable, otherwise use `UPPER_SNAKE_CASE` identifying the provider and credential purpose. For multiple authorized consumers, use supported references where possible and verify each binding. Verify the saved entry without displaying its value. Record only the project, environment, path, secret name, and verification status in handoffs.
- Keep short-lived session credentials and vendor-managed OAuth state in their managed systems. Store operator-supplied credentials exposed in chat or logs in the owning project's quarantine path, outside runtime bindings, pending rotation. Preserve any existing active value unless replacement is authorized and verified.
- Reserve any approved Cloudflare Global API Key for macOS. Give `legion.megabyte.space`, `ubuntu.megabyte.space`, and each other enrolled host separate revocable Cloudflare tokens scoped to the accounts, zones, and permission groups needed for its approved workflows. Verify the required operations from the intended service identity before enabling unattended jobs.
- Do not export retrieved secrets to GitHub Actions command files (`GITHUB_ENV`, `GITHUB_OUTPUT`, `GITHUB_STATE`, `GITHUB_STEP_SUMMARY`) or shared shell startup files. Do not print environment dumps, shell tracing, secret-returning commands, or raw provider transcripts in run artifacts.
- Workflow/native child environments omit Actions command-file paths and runner tokens. This reduces accidental leakage; it does not isolate tools executing as the same OS user. Privileged runners must execute trusted owner code only.
- Resolve a particular needed credential through the broker. Do not bulk-read sibling projects' `.env` files, browser profiles or authentication homes for discovery. Check deployed secret names when appropriate; listing a name does not reveal its value.
- Official Codex/Claude CLIs own OAuth. Never parse/copy their credentials into a gateway, application API or GitHub artifact. Route DeepSeek through the approved OpenCode configuration in [[agent-provider-policy]]. Keep local agent traffic outside Cloudflare AI Gateway.
- Generate a new app-owned signing secret only when the task authorizes that app/configuration and no existing value needs preservation. Never overwrite live data-encryption keys or rotate third-party credentials blindly.
- Track encrypted secrets as `store:name`; validate, route, and retire each exact source with evidence. Keep human-admin, WARP enrollment, MCP/application Access, and runtime capabilities separate, and treat provider-derived caches as regenerable metadata. See the [secret-estate spec](https://github.com/heymegabyte/agent-skills/blob/main/openspec/changes/harden-infisical-secret-estate-routing/specs/fleet-secret-estate/spec.md).
- If exposure is confirmed, stop the leaking path and restrict access to the affected records. Notify the owner through the approved incident process.
- Preserve required evidence under controlled retention. Arrange authorized provider revocation and replacement. Removing a log does not revoke a credential.

Canonical host operations: [FLEET.md](../control-plane/FLEET.md). Generic product provisioning: [secret-provisioning.md](secret-provisioning.md).
