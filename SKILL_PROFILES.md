# Skill Profiles

Start with `01-operating-system/SKILL.md`. Use [the router](_router.md) to resolve category numbers and references. These lists are menus. Open only the guidance relevant to the requested change and the paths it affects. Follow `rules/agent-provider-policy.md` for provider selection and `rules/account-entitlements.md` for eligible capacity.

## Domain → Profile

Choose by requested deliverable and existing architecture first. Use repository names as hints.

| Pattern | Profile |
|---------|---------|
| `*-foundation`, `*-mission`, `*-charity`, `donate-*`, `give-*` | Nonprofit |
| `*-api`, `api.*`, `*-service` | API Service |
| `*-cli`, `*-tool`, `*-lib`, `*-plugin`, `*-sdk` | Developer Tool |
| `*-app`, `*-dashboard`, `*-portal`, `*-hub` | SaaS Application |
| `*-ops`, `*-admin`, `*-internal`, `*-backoffice` | Internal Tool |
| `*-micro`, `*-nano`, single-purpose hosted apps | Micro-SaaS |
| `*-landing`, `*-marketing`, public information sites | Marketing Site |

### Ambiguous cases

- A Workers configuration or Hono route can serve HTML, JSON or both. Inspect the user journey and response type.
- A private staff dashboard uses Internal Tool. A customer subscription portal uses SaaS Application.
- A public SDK uses Developer Tool. Add the API Service contract references when it also changes the service.
- For mixed repositories, choose the affected surface. Add another profile only for a dependency the change crosses. If the target remains unclear, start with `02`.

### Process skills — add the flow

Use [the manual process guide](commands/process.md) for multi-step work. Where the client exposes it, the user can invoke `/process`. Otherwise follow the guide directly.

- Follow `rules/openspec-operating-contract.md` for classification. For durable edits, create or update the relevant change before implementation.
- Apply `rules/openspec-change-ownership.md` for one owner per change. An independent reviewer reports findings and the owner applies fixes.
- For site work use `rules/website-build-doctrine.md`, `rules/frontend-stack.md` and `rules/website-build-manifest.md`. Prefer ProjectSites.dev and Cloudflare, with React, Vite and `@theme.tools/ui` for interfaces.
- Apply `rules/feature-flags.md` to new features. Start disabled with zero rollout. Run checks independently of GitHub Actions, which stays disabled by default.
- For applicable releases use `rules/production-delivery-closure.md` and verify the running revision. For Workers include server-side Sentry and `13/workers-tracing-otlp`.

## Marketing Site

For a new public site, start with `15` and `16`. Include `07/accessibility-gate`, `07/performance-optimization` and `08/uptime-and-health` for verification. Add forms, email and localization only where used.

- `02`
- `06/contact-forms-and-endpoints`
- `06/custom-error-pages`
- `06/domain-provisioning`
- `06/internationalization`
- `06/web-manifest-system`
- `09/seo-and-keywords`
- `09/email-templates`
- `10`
- `11`
- `12`
- `21`
- `22`
- `23`
- `25`
- `26`

## SaaS Application

Start with `02`. Follow a customer journey from onboarding through the requested outcome. Add billing only for paid products and tenant isolation when accounts share infrastructure.

### Core + refs (load first)

Choose the relevant API, session, persistence and background-job contracts before implementation.

- `05/api-design-and-documentation`
- `05/auth-and-session-management`
- `05/background-jobs-and-workflows`
- `05/drizzle-orm-and-migrations`
- `05/enterprise-multi-tenancy`
- `05/mcp-and-cloud-integrations`

### Build (06)

- `06/admin-dashboard`
- `06/ai-chat-widget`
- `06/data-tables`
- `06/empty-states-and-loading`
- `06/file-uploads-and-storage`
- `06/keyboard-shortcuts-and-command-palette`
- `06/notification-center`
- `06/onboarding-and-first-run`
- `06/realtime-and-websockets`
- `06/rich-text-editor`
- `06/site-search`
- `06/webhook-system`

### Quality (07)

- `07/accessibility-gate`
- `07/agentic-security`
- `07/performance-optimization`
- `07/security-hardening`

### Deploy (08)

Test recovery for persistent data and verify the running version after release.

- `08/ci-cd-pipeline`
- `08/backup-and-disaster-recovery`
- `08/uptime-and-health`

### Content (09)

- `09/documentation-and-codebase-hygiene`
- `09/seo-and-keywords`

### Growth (13)

- `13/sentry-alert-rules`
- `13/analytics-configuration`
- `13/conversion-optimization`
- `13/feature-flags-and-experiments`
- `13/stripe-billing` for subscriptions under `rules/payments.md`
- `13/user-feedback-collection`

### Requirements packs

- `21`
- `22`
- `23`
- `24`
- `25`
- `26`
- `27`

## Micro-SaaS

Start with `02` and the single workflow that delivers value. Use `08/uptime-and-health` for the deployed service. Retain applicable privacy and accessibility checks as the scope shrinks.

### Architecture (05)

- `05/api-design-and-documentation`
- `05/auth-and-session-management`
- `05/drizzle-orm-and-migrations`

### Build (06)

- `06/contact-forms-and-endpoints`
- `06/custom-error-pages`
- `06/file-uploads-and-storage`
- `06/notification-center`
- `06/site-search`
- `06/webhook-system`

### Quality (07)

- `07/accessibility-gate`
- `07/performance-optimization`
- `07/security-hardening`

### Content (09)

- `09/seo-and-keywords`

### Growth (13)

- `13/sentry-alert-rules`
- `13/conversion-optimization`
- `13/email-marketing-and-listmonk`
- `13/feature-flags-and-experiments`
- `13/stripe-billing` for subscriptions under `rules/payments.md`

### Requirements packs

- `21`
- `22`
- `24`
- `25`
- `26`
- `27`

## Nonprofit

For a public site include `15`, `16`, `07/accessibility-gate` and `08/uptime-and-health`. For donations follow `rules/payments.md` and `06/stripe-first-donations`. Distinguish a one-time gift from a recurring subscription. Verify receipts in a sandbox without charging donors.

- `02`
- `06/blog-and-content-engine`
- `06/contact-forms-and-endpoints`
- `06/domain-provisioning`
- `06/internationalization`
- `06/web-manifest-system`
- `09/email-templates`
- `09/seo-and-keywords`
- `09/social-automation`
- `13/stripe-billing` for subscriptions under `rules/payments.md`
- `13/user-feedback-collection`
- `21`
- `22`
- `23`
- `25`
- `26`

## API Service

Start from consumers, inputs, response schemas and failure behavior. Add streaming, tenant isolation and background work when the API uses them.

### Architecture (05)

- `05/api-design-and-documentation`
- `05/auth-and-session-management`
- `05/background-jobs-and-workflows`
- `05/cf-auto-provision`
- `05/drizzle-orm-and-migrations`
- `05/enterprise-multi-tenancy`
- `05/mcp-and-cloud-integrations`
- `05/openapi-generation`
- `05/shared-api-pool`

### Planning + Build

- `02`
- `06/realtime-and-websockets`
- `06/webhook-system`

### Quality (07)

- `07/agentic-security`
- `07/contract-testing`
- `07/performance-optimization`
- `07/security-hardening`

### Deploy (08)

Test recovery for persistent data and verify the running version after release.

- `08/backup-and-disaster-recovery`
- `08/changelog-and-releases`
- `08/ci-cd-pipeline`
- `08/uptime-and-health`

### Growth (13)

- `13/feature-flags-and-experiments`
- `13/sentry-alert-rules`

### Requirements packs

- `21`
- `25`
- `26`
- `27`
- `28`

## Developer Tool

Check the packaged entry point, installation, help, exit codes and errors. Use `07/contract-testing` for public interfaces. Add SEO and media only for public documentation or visual assets.

- `02`
- `05/api-design-and-documentation`
- `05/mcp-and-cloud-integrations`
- `07/security-hardening`
- `07/semgrep-codebase-rules`
- `08/changelog-and-releases`
- `08/ci-cd-pipeline`
- `09/documentation-and-codebase-hygiene`
- `09/seo-and-keywords`
- `12`

## Internal Tool

Start with `02` and the staff workflow. Verify access for each role, including denied operations. Limit analytics to approved events and exclude private records.

### Architecture (05)

- `05/api-design-and-documentation`
- `05/auth-and-session-management`
- `05/drizzle-orm-and-migrations`
- `05/enterprise-multi-tenancy`

### Build (06)

- `06/admin-dashboard`
- `06/chat-native-dashboard`
- `06/data-tables`
- `06/keyboard-shortcuts-and-command-palette`
- `06/notification-center`
- `06/site-search`

### Quality (07)

- `07/accessibility-gate`
- `07/agentic-security`
- `07/security-hardening`

### Deploy + Growth

- `13/sentry-alert-rules`
- `08/uptime-and-health`
- `13/analytics-configuration`
- `13/feature-flags-and-experiments`

### Requirements packs

- `21`
- `24`
- `25`
- `26`
- `27`
