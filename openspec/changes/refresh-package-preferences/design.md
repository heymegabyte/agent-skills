## Section evidence

The repository chooses defaults. The following references document capabilities, API names and limitations.

- Metadata and selection follow the backend pack, [npm metadata](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [dependency audits](https://docs.npmjs.com/cli/v11/commands/npm-audit/) and [open source criteria](https://opensource.org/osd).
- CLI and native dependencies follow [Go module management](https://go.dev/doc/modules/managing-dependencies).
- UI components follow [React](https://react.dev/reference/react) and [Vite SSR](https://vite.dev/guide/ssr.html).
- Tables use the [TanStack React adapter](https://tanstack.com/table/v8/docs/framework/react/react-table) and [WAI sortable headers](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/).
- Forms use [Zod JSON Schema conversion](https://zod.dev/json-schema).
- API contracts use [Hono OpenAPI](https://hono.dev/examples/hono-openapi) and [Zod to OpenAPI](https://github.com/asteasolutions/zod-to-openapi).
- Editors follow [Monaco ESM integration](https://github.com/microsoft/monaco-editor/blob/main/docs/integrate-esm.md).
- Media uses [Uppy XHR Upload](https://uppy.io/docs/xhr-upload/).
- Audio follows the [Cloudflare retirement notice](https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/), [Piper engine](https://github.com/OHF-Voice/piper1-gpl) and [voice model licensing](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md).
- Charts use [ECharts accessibility](https://echarts.apache.org/handbook/en/best-practices/aria/).
- Motion follows [reduced motion preferences](https://motion.dev/docs/react-use-reduced-motion).
- Collaboration draws on [Yjs](https://docs.yjs.dev/).
- Authentication follows [Better Auth on Hono](https://www.better-auth.com/docs/integrations/hono).
- Notifications use [SES sending](https://docs.aws.amazon.com/ses/latest/dg/send-email.html) and [React Email rendering](https://react.email/docs/utilities/render).
- Data uses [Hyperdrive with pg](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/node-postgres/).
- Observability and tests use [Sentry for Cloudflare](https://docs.sentry.io/platforms/javascript/guides/cloudflare/) and [Playwright](https://playwright.dev/docs/intro).
- Payments use [Payment Element](https://docs.stripe.com/payments/payment-element) and [Connect](https://docs.stripe.com/connect).
- Control flow follows [Effect retry policies](https://effect.website/docs/error-management/retrying/).
- Agent runtimes use [Cloudflare Agents](https://developers.cloudflare.com/agents/) and [Containers](https://developers.cloudflare.com/containers/).
- Automation uses [Cloudflare Workflows](https://developers.cloudflare.com/workflows/).
- ProjectSites search references [Cloudflare AI Search](https://developers.cloudflare.com/ai-search/).
- Package decision records use [npm package metadata](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
