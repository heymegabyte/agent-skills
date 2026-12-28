---
last_reviewed: 2026-10-04
superseded_by: null
name: "supervisor-skills-index"
priority: 4
pack: "backend"
triggers:
  - "find the right supervisor skill"
  - "list supervisor skills"
---

# Supervisor Skills Index

Start with the user journey and open only the rules that govern its data, interface and operations.

## Choose by responsibility

- [Stack selection](stack-selector.md) and [frontend](frontend-stack.md) cover new React and Vite work with `@theme.tools/ui`.
- [Angular](angular.md) covers authorized legacy maintenance and migration only.
- [Validation](validation-error-handling-supervisor.md) and [forms and editors](forms-editors-content-supervisor.md) govern input, errors and drafts.
- [Documents](media-file-document-supervisor.md), [visualization](visualization-maps-diagrams-supervisor.md) and [motion](motion-interaction-supervisor.md) govern rich interfaces.
- [Collaboration](collaboration-sync-supervisor.md), [authorization](auth-permissions-security-supervisor.md) and [data](database-data-supervisor.md) govern shared state.
- [Notifications](notifications-email-webhooks-supervisor.md) and [workflows](workflow-automation-supervisor.md) govern delivery and durable jobs.
- [Observability](observability-ops-supervisor.md) and [AI](ai-agent-supervisor.md) govern telemetry and model boundaries.
- [Browser testing](crawling-testing-browser-supervisor.md) and [Cloudflare hosting](cloudflare-hostable-supervisor.md) govern verification and deployment.

## Dependency discipline

- Consult the [package registry](package-preference-registry.md). Check existing shared components before adding dependencies.
- Review actual need, license, runtime, accessibility, bundle cost, server rendering and maintenance. Reject duplicate or incompatible kits.
- Record the decision to install, defer, isolate behind an adapter or reject. Listing a package never installs or authorizes it.
