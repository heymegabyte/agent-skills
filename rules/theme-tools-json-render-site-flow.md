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
  - "theme.tools MCP compile_site"
---

# Generate a website from one JSON document

Compile public routes into one validated site.json, then verify the rendered site and its private service bindings separately.

## Start with the current compiler

- Preserve existing projects. For new products run `node scripts/materialize-master-site-template.mjs ../my-site` from a dependency-installed, qualified theme.tools checkout.
- Inspect `templates/master-site-template/src/App.tsx`, `SERVICES.md`, `docs/json-sites.md` and the released UI package exports. Follow the exact manifest spelling.
- Search Storybook, the preset inventory and shared capability registry. Choose the closest complete page before composing sections. Try options and slots before adding variants.
- Use `generateSite` from `@theme-tools/ui/json-site` offline. Where discovered and approved, `theme_tools_generate_site` accepts the same public brief. Keep unpublished inputs local.

```json
{
  "templateId": "preset-001-saas-product",
  "title": "Field Notes",
  "tagline": "Record each site visit with your team."
}
```

- This is compiler input. Choose exactly one selector, query or templateId. Use `searchSites` to resolve candidates. A model should return only schema-valid JSON, without fences or executable code.
- Read the selected routes. Assign each path once, merge by exact path, reject duplicates and unknown components, then run `compileSite` with authored pages and `requireComplete: true`.
- Require empty previewPaths. Preserve the prior spec and user edits on revision. Save only the compiled spec (MCP structuredContent.spec) as `src/site.json`. Reject null launch pages and fixture copy.
- Render via `JsonSite` from `@theme-tools/ui/json-site-react`. Keep the json-render.dev root and elements graph intact. Never substitute the service plan, legacy SiteConfig or a generic tree validator.
- For legacy UniversalSite consumers preserve their supported format until an explicit migration verifies equivalent routes, content, bookmarks, metadata and accessibility.

## Grow the reusable library

- Prefer existing options, then composed presets, then a new shared element. Put cross-product logic, validators, forms, hooks, connectors, actions and Cloudflare services in theme.tools.
- Add new elements to schema, catalog, renderer, exports, Storybook and compiler discovery together. Include real examples, bounded inputs, documented defaults and invalid-input tests.
- Graduate recurring layouts into complete templates with loading, empty, failure, permission and recovery states. Examples include Markdown blog index and reader, onboarding, billing, search and settings.
- For blog routes inspect `docs/markdown-blog.md` and `templates/master-site-template/examples/markdown-blog.json` (Website props.blog for browser routes). Check installed capabilities before selecting a template. Accept reviewed Markdown as data, restrict links and exclude drafts and executable markup.
- Keep private data, tenant grants and credentials outside site.json. Resolve named actions through reviewed server handlers. Validate authorization, retries and durable results separately.
- Use the generated service plan to map applicable Cloudflare capabilities, webhooks, MCP tools and automation. Treat bindings, grants and real provider effects as separate verification tasks.

## Prove the result

- Run frozen install, peer checks, tests, `pnpm verify:theme-tools` and build in the materialized project. Verify qualified registry versions outside the source workspace before rollout.
- Preview each route from home and as a deep link. Check mobile and desktop, keyboard, reload, invalid payloads and actual service effects. Apply [product outcomes](product-outcomes.md).
- Preserve compiled JSON, catalog and package versions, route coverage and deployment evidence. A generated draft alone cannot prove a working SaaS.
