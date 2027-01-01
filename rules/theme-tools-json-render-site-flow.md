---
name: "theme-tools-json-render-site-flow"
priority: 2
pack: "core"
description: Use when building a website from JSON via theme.tools + json-render — the master starter, generated spec, registered templates and private services.
triggers:
  - "json-render"
  - "theme.tools and json-render"
  - "compact json-render spec"
  - "build a site from JSON"
  - "build a website from JSON"
  - "generate a website from JSON"
  - "theme.tools site"
  - "site.json"
  - "UniversalSite"
  - "SiteConfig"
  - "minimal code website"
  - "rapidly build websites"
  - "master site template"
  - "theme.tools starter"
  - "theme.tools sign-in"
  - "theme.tools service connections"
  - "theme-tools accounts"
  - "theme.tools accounts"
  - "theme.tools MCP compile_site"
---

# Generate a website from one JSON document

## Choose the starter

- Preserve existing projects. For new sites use a fresh sibling outside the checkout and bundle. Start in a clean, dependency-installed `heymegabyte/theme.tools` checkout at the approved revision.
- Without a complete reviewed set, build from source with `node scripts/materialize-master-site-template.mjs ../my-site`.
- Prefer reuse for a reviewed local bundle of that revision. Require the independently trusted SHA-256 of `package-slsa-provenance-attestation.json` and its bound qualification receipt.
- Run `node scripts/materialize-master-site-template.mjs ../my-site --bundle "$BUNDLE" --receipt-sha256 "$ATTESTATION_SHA256" --provenance-receipt "$QUALIFICATION_RECEIPT"` only with all three.
- Never guess a digest or trust the bundle's own hash. Stop on mismatch or verification failure. Preserve the destination, investigate and never silently retry from source.
- Keep `theme-tools-source.json`, `vendor/*.tgz`, the lockfile and workspace settings together.

## Compose one site

- Inspect `templates/master-site-template/src/App.tsx`, `SERVICES.md`, `docs/json-sites.md` and released package exports. Use exact manifest names.
- Search Storybook, templates and the capability registry. Prefer options and slots, then composed presets, then a new shared element.
- Use `searchSites` and `generateSite` from `@theme-tools/ui/json-site` offline. Use `theme_tools_generate_site` only when available and approved for public input. Keep unpublished content local.
- Supply either `query` or `templateId` as the sole selector. Return schema-valid JSON without fences or code, e.g. `{"templateId":"preset-001-saas-product","title":"Field Notes","tagline":"Record each site visit with your team."}`.
- Assign registered routes once. Parallel authors return one JSON draft per path. Reject duplicates and unknown components.
- If the installed starter ships `scripts/compose-site.mjs` and untouched `src/site.json` contains `null`, initialize it once from the project root. Stop on errors. Never reset an existing site.
  - Run `node scripts/compose-site.mjs brief.json home.json gallery.json` with one optional draft per route, or pass the brief alone.
  - For a reviewed complete document downloaded to the project root, run `node scripts/compose-site.mjs site.json` alone.
- For earlier starters and later edits, preserve user changes and merge by exact path. Run `compileSite` with authored pages and `requireComplete: true`.
- Require empty `previewPaths`. Save only the compiled spec (MCP `structuredContent.spec`) as `src/site.json`. Reject null launch pages and fixture copy. Never substitute a service plan or generic tree validation.
- Render the json-render.dev root and elements with `JsonSite` from `@theme-tools/ui/json-site-react`. Keep legacy UniversalSite formats until migration verifies routes, content, bookmarks, metadata and accessibility.
- Keep reusable UI, validators, actions and Cloudflare services in theme.tools. Update schema, catalog, renderer, exports, Storybook and compiler discovery together with examples, defaults, bounds and invalid-input tests.
- Turn recurring layouts into templates with loading, empty, failure, permission and recovery states. Check installed capabilities first.
- For blogs inspect `docs/markdown-blog.md` and `templates/master-site-template/examples/markdown-blog.json` (Website props.blog). Restrict links, exclude drafts and executable markup, and treat reviewed Markdown as data.
- Select needed libraries from the 40 capabilities. Resolve actions server-side. Verify bindings, authorization, retries, webhook delivery and durable effects independently.

## Plan accounts offline

- Use the verified local `@theme.tools/sdk`. In theme.tools, list supported IDs with `./apps/web/node_modules/.bin/theme-tools accounts list`. Choose one target.
- For theme.tools itself use `./apps/web/node_modules/.bin/theme-tools accounts plan web`.
- For a site use `./apps/web/node_modules/.bin/theme-tools accounts plan site https://studio.example github google-drive` with its exact HTTPS origin, without a path or trailing slash.
- In a private Worker with the SDK use `./node_modules/.bin/theme-tools`. Hold on a missing or stale SDK. [pnpm exec can reinstall dependencies](https://pnpm.io/settings/build#verifydepsbeforerun) even for a read.
- Omit IDs for sign-in alone. Otherwise choose each supported ID once. `plan-only` lists scopes, callbacks and bindings. It cannot register clients, enable flags or establish consent.
- Better Auth uses `/api/auth/callback/<provider>` on sites and `/api/mcp-auth/callback/<provider>` on Web. Configure the magic link sender separately.
- OAuth services need separate clients at `/api/account/callback/<provider>`. Owners enter supported API keys privately in Settings.
- Keep private data, credentials, plans, grants and connection IDs out of prompts, public MCP and `site.json`. Resolve connections server-side. Authorize workflow actions separately and check private MCP bearer scopes.
- Follow `templates/master-site-template/SERVICES.md` and `docs/integrations/account-services.md`. Respect held flags and approvals. Verify sign-in, service consent, workflow execution and MCP access independently.

## Prove the result

- Run a frozen install, peer checks, tests, `pnpm verify:theme-tools` and build in the materialized project. Verify qualified registry versions outside the source workspace before rollout.
- Preview every route from home and by deep link. Check mobile, desktop, keyboard, reload, invalid payloads and actual service effects. Apply [product outcomes](product-outcomes.md).
- Preserve compiled JSON, catalog and package versions, route coverage and deployment evidence. A draft alone cannot prove a working SaaS.
