---
pack: "core"
name: "theme-tools-compact-json"
priority: 3
triggers: []
---

# Compact theme.tools composition

- Express large sites through minimal json-render specs. Share schema, behavior and defaults between theme.tools MCP and npm. Keep product repos declarative.
- The canonical, verified end-to-end flow (master template → MCP `compile_site` → `site.json` `SiteConfig` → `UniversalSite` render → extend-when-missing), the consumable-subpath map, and the current scope-split blocker live in [[theme-tools-json-render-site-flow]]. Read it before building a site from JSON.
