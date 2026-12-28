# React guide review

## Evidence boundary

Reviewed all 621 original lines, frontmatter and 26 original section headings across the three guides. The revised guides have 27 sections including a new request lifecycle subsection. The source mapping groups related topics. The external sources cover platform behavior. Local rules determine design, stack, package ownership and operational defaults.

Checked `rules/theme-tools-canonical-components.md`, `rules/theme-tools-skill-integration.md` and `config/theme-tools-skill-map.json`. In the sibling theme.tools workspace, inspected `packages/ui/package.json`, `src/index.ts` and component sources for `StatCard`, `TableScrollRegion` and `Button`. Its manifest names `@theme-tools/ui` 1.0.101. Verified `@theme.tools/tables` 1.0.3 exports `./react` and that `packages/tables/src/react.ts` supplies a view model. A string in its descriptor does not prove an importable grid component exists. No package edits or new import paths were needed.

## Rich text editor

| Original sections | Primary references and decision |
| --- | --- |
| Wrapper, tools and uploads | [React lifecycle](https://react.dev/reference/react/useEffect), [Editor.js configuration](https://editorjs.io/configuration/), [cleanup](https://editorjs.io/destroyer/), [image plugin](https://github.com/editor-js/image). Use an instance-owned mount and tolerate disposal before readiness. |
| Block JSON | [Saving data](https://editorjs.io/saving-data/), [list representation](https://github.com/editor-js/list). Separate editor version and application revision, retain legacy list migration. |
| D1 schema and Hono save/load | [JSON validity](https://www.sqlite.org/json1.html), [insert-select](https://www.sqlite.org/lang_insert.html), [returning rows](https://www.sqlite.org/lang_returning.html), [D1 binding](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [Hono validation](https://hono.dev/docs/guides/validation). Store immutable tenant-scoped revisions with a single conditional write. |
| Server rendering | [React server APIs](https://react.dev/reference/react-dom/server), [DOM content](https://react.dev/reference/react-dom/components/common). Render validated typed nodes. |
| Custom blocks | [Tools API](https://editorjs.io/tools-api/). Cover insertion, validation, read-only behavior, persistence, rendering and disposal. |

## Data tables

| Original sections | Primary references and decision |
| --- | --- |
| Grid setup and export actions | [Server-side datasource](https://www.ag-grid.com/react-data-grid/server-side-model-datasource/), [pagination](https://www.ag-grid.com/react-data-grid/server-side-model-pagination/), [Quick Filter](https://www.ag-grid.com/react-data-grid/filter-quick/), [CSV](https://www.ag-grid.com/react-data-grid/csv-export/), [Excel](https://www.ag-grid.com/react-data-grid/excel-export/). Translate server queries and distinguish loaded rows from complete exports. |
| Hono pagination API | [Zod](https://zod.dev/api), [Hono](https://hono.dev/docs/guides/validation), [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch), [indexes](https://developers.cloudflare.com/d1/best-practices/use-indexes/), [SQLite functions](https://www.sqlite.org/lang_corefunc.html). Use a closed column map, bound values and a common count/page scope. |
| Column definitions | [Columns](https://www.ag-grid.com/react-data-grid/column-definitions/), [accessible sorting](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/). Preserve zero amounts, status text, row action labels and typed filters. |
| Infinite scroll | [Infinite model](https://www.ag-grid.com/react-data-grid/infinite-scrolling/), [row-value cursors](https://www.sqlite.org/rowvalue.html). Distinguish row models, reset cache when filtering. |
| Print layout | [Grid printing](https://www.ag-grid.com/react-data-grid/printing/), [browser printing](https://developer.mozilla.org/en-US/docs/Web/API/Window/print). Print a bounded, ready dataset. |
| Theme | [Theming API](https://www.ag-grid.com/react-data-grid/theming/), [accessible tables](https://www.w3.org/WAI/tutorials/tables/). Apply shared tokens and preserve header relationships. |

## Admin dashboard

| Original sections | Primary references and decision |
| --- | --- |
| Philosophy, architecture, auth | [TanStack Router](https://tanstack.com/router/latest/docs/framework/react/guide/authenticated-routes), [Hono sessions](https://www.better-auth.com/docs/integrations/hono), [membership](https://www.better-auth.com/docs/plugins/organization), [Hono CSRF scope](https://hono.dev/docs/middleware/builtin/csrf). One React shell, independent route and API authorization. |
| Overview, moderation, feedback, testimonials | [D1 batches](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch), [conditional write results](https://www.sqlite.org/lang_returning.html). Handle stale actions, tenant boundaries, consent and mixed currencies. |
| Embedded editor and design | [Frame capabilities](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe), [React SSR](https://react.dev/reference/react-dom/server), [table accessibility](https://www.w3.org/WAI/tutorials/tables/). Require a verified handoff, fallback and responsive navigation. |
| Critique chat, features and implementation | [Messages API](https://platform.claude.com/docs/en/api/messages/create), [React content handling](https://react.dev/reference/react-dom/components/common). Keep history on server and include each new message once. |
| Quick actions | [Cache purge](https://developers.cloudflare.com/cache/how-to/purge-cache/), [Playwright](https://playwright.dev/docs/test-cli), [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview). Scope actions and report links to the release. |
| Notification | [SES API](https://docs.aws.amazon.com/ses/latest/dg/send-email-api.html). Follow the local transactional email policy and deduplicate by release and recipient. |

## Local verification

- Parsed the three YAML headers, JSON fixture and relative links. Checked fence balance and absence of the superseded UI framework, query-key access and permissive block validation examples.
- Transpiled the TSX effect and TypeScript page planner with TypeScript 5.9.3. Executed the planner using the local Zod v4 entry and Node 24 in-memory SQLite. Count and sorted pages agreed for duplicate names, zero amounts, date boundaries, status and text filters, separate tenants and an empty final page. Rejected unsupported sort columns, reversed dates and excessive limits.
- Ran both editor SQL blocks against SQLite with numbered bindings. Verified create, stale write, next revision, tenant separation and invalid JSON rejection. Ran moderation SQL against a fixture and verified wrong-tenant rejection, a successful approval and stale retry rejection.
- Scoped `git diff --check` and `openspec validate review-react-components --strict` passed. This was a documentation change. No React host app was built, and no browser, live D1, external editor, email or AI request ran. The editor effect depends on adapter-owned variables and was syntax-checked only.
