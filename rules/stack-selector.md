---
last_reviewed: 2026-06-29
superseded_by: null
name: "stack-selector"
priority: 2
pack: "frontend"
triggers:
  - "react or angular"
  - "what stack"
---

# Stack Selector

Use the [canonical frontend stack](frontend-stack.md) for all Emdash sites and applications: React 19, Vite, and ui.theme.tools. Resolve the package name from the target registry and lockfile.

- Marketing sites and simple funnels use SSR or SSG with minimal client state.
- Dashboards, portals, builders, and other long-lived applications use the same stack with feature ownership, typed routes, deliberate state boundaries, and observability.

Use the [Angular reference](angular.md) only for explicitly authorized maintenance of an existing Angular codebase.
Do not add a second framework for a dashboard, generated child site or embedded tool.
