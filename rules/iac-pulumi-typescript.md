---
name: "iac-pulumi-typescript"
priority: 2
pack: "core"
triggers:
  - "pulumi"
  - "terraform"
  - "opentofu"
  - "infrastructure as code"
  - "provision cloudflare resources"
last_reviewed: 2026-12-25
superseded_by: null
---

# IaC = Pulumi in TypeScript (not Terraform)

Author ALL new infrastructure-as-code as **Pulumi programs in TypeScript**, never Terraform/OpenTofu. This is the estate IaC default (Brian directive 2026-12-25). Preserve existing Terraform/OpenTofu until a deliberate, state-safe migration. Cross-links: `[[code-style]]` · `[[brian-preferences]]` (§ Language preference) · `[[cloudflare-native-provisioning]]` · `[[cloudflare-code-mode-mcp]]` · `[[stack-selector]]` · `[[one-way-two-way-doors]]` · `[[inverted-abstraction-pyramid]]`.

## The directive

- **New IaC → Pulumi (TypeScript).** Prefer `@pulumi/cloudflare` + the Pulumi CLI (or the Automation API) over `terraform`/`tofu` for new infrastructure. Cloudflare stays the primary provider; the **Code Mode MCP** (`[[cloudflare-code-mode-mcp]]`) remains the imperative day-to-day lever — Pulumi is for the declarative, stateful, reviewed layer.
- **Existing Terraform stays until migrated.** A working TF stack with live state is a one-way-ish door (`[[one-way-two-way-doors]]`) — never blind-rewrite it. Migrate deliberately (`pulumi import` / state import), verify parity against a `pulumi preview`, keep a rollback. Capture each migration as its own change; don't bundle it into unrelated work.
- **TypeScript only** for Pulumi (never Python / Go / YAML / C#). Bash still owns the glue/CI around `pulumi` invocations (`[[code-style]]`).

## Fully leverage TypeScript (the "every TS feature" bar)

- **`ComponentResource` for every reusable grouping** — a typed class extending `pulumi.ComponentResource`; call `super("org:module:Type", name, {}, opts)`, pass `{ parent: this }` to EVERY child resource, end with `this.registerOutputs({...})`. Expose a reviewed interface, not raw cloud primitives (`[[inverted-abstraction-pyramid]]`).
- **Strict typed args** — `interface FooArgs { zoneId: pulumi.Input<string>; … }`; never `any` (use `unknown`); `readonly` outputs typed `pulumi.Output<T>` (`[[code-style]]` § TypeScript).
- **Pass `Output`→`Input` directly; never create resources inside `.apply()`** — preserves dependency tracking + preview visibility. Use `pulumi.interpolate` / `pulumi.all([...])` for compound/string values; resolve async at the class level, not in `index.ts`.
- **Secrets via `config.requireSecret()` / `--secret`** — never plaintext in state (`[[secret-provisioning]]`, `[[cloudflare-native-provisioning]]` — scoped CF token, never the global key). Pin `@pulumi/cloudflare` to a minor version (its schema changes often); review the changelog before bumping.
- **Encode secure defaults in the component** (`proxied`, min-TLS, DNSSEC) and write Vitest/Jest tests for security-critical props (public access, TLS, auth). Always `pulumi preview` before `pulumi up`; prefer the typed in-process **Automation API** for programmatic orchestration.

## Verify

- New IaC is a `*.ts` Pulumi program (ComponentResource, typed args, no `any`, secrets via `requireSecret`) — not a new `*.tf`.
- A preview was reviewed before apply; existing Terraform was migrated deliberately (not blind-rewritten) with verified parity + rollback.
