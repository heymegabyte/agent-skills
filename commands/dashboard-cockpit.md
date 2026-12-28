---
description: "Upgrade an authenticated React dashboard with accessible navigation and verified offline behavior."
argument-hint: "[dashboard path or feature]"
disable-model-invocation: true
---

<SUBAGENT-STOP/>

# Dashboard upgrade

Use `$ARGUMENTS` to identify the dashboard, authorized users and the most important tasks. Inventory current routes, permissions, data owners and release checks. Capture a baseline before changing behavior.

## Layout and navigation

- Compose React 19, Vite and `@theme.tools/ui` components. Reuse the project's authenticated shell, theme tokens, breadcrumb model and route guards. Keep authorization checks on the server.
- Use TanStack Router links and nested routes for internal navigation. Preserve query filters, history, deep links and keyboard behavior. Use normal links for downloads and external destinations.
- Keep the active tenant visible. Clear scoped state on account changes. Confirm destructive actions against the current resource and prevent duplicate submissions.
- Give each view a useful loading, empty, populated, denied, offline and retry state. Keep errors near the failing action and restore focus after dialogs.

## Visual and language checks

- Use the black and cyan theme with readable text and distinct focus indicators. Test dense tables at zoom, compact drawers with touch, reduced motion and high contrast. Never use color alone for status.
- Move labels, error messages and accessible names into the app's message catalog. Test pluralization, long translations and locale-aware dates and amounts with `Intl`. Avoid an untranslated second-locale claim.
- Add shortcuts, a command palette or density controls only when they improve a measured task. Keep shortcuts out of editing fields.

## Installation and private data

- Check the manifest, icons, install path, scope and upgrade behavior. Cache versioned public assets only. Keep authenticated HTML, tenant data, session APIs and private downloads out of shared caches.
- Test logout, account switching and recovery from a stale service worker. Limit native bridge work to an authorized native shell with a demonstrated need.

## Navigation regression test

Use an isolated Playwright context. Set a random marker in the current document after login. Cross several internal routes, including back and forward, and assert the destination content, URL and retained marker after each transition. Count main-frame document requests too.

A full document load must replace the marker. Test that control separately with an explicit reload. A navigation timing entry alone cannot show whether the document survived an internal transition.

## Verification and handoff

- Exercise rapid navigation, invalid links, unsaved forms, expired sessions and interrupted saves against synthetic data. Test direct requests and refreshes at every required breakpoint.
- Run the project build, lint, types, unit, browser, accessibility and performance suites. Include screenshots and trace locations without session data.
- Record routing, localization, cache policy and rollback in project docs. Report a verdict, evidence and remaining gaps for each affected journey. Apply [delivery checks](../rules/production-delivery-closure.md) before claiming a live result.
