---
last_reviewed: 2026-12-21
superseded_by: null
name: "browser-automation-routing"
priority: 2
pack: "infra"
triggers:
  - "browser automation"
  - "stagehand"
  - "browser rendering"
  - "scrape"
  - "browser interaction"
  - "playwright"
paths:
  - "**/e2e/**"
  - "**/*.spec.ts"
  - "src/**/*browser*"
---

# Browser Automation Routing

Review temporary tabs, windows, programs, processes and services before opening more, every 15 minutes and at closeout. Clean up only verified idle task-owned resources. See `~/.agentskills/rules/always.md` under Periodic resource cleanup.

## Select by task and state

1. Prefer browse.tools for every supported journey. Add other approved browser APIs only for extra parallel swarm capacity. Legion delegates only.
2. When capabilities fall short, Paperclip can use Browser MCP or coordinate through Orca. Use an authorized signed-in Chrome tab on eligible Ubuntu or macOS desktops. Never export cookies.
3. If browser controls cannot perform the task, use cua-driver with scoped periodic screenshots. Verify focus before input and results afterward. Keep sensitive content private.

## Managed runner details within that order

- For approved parallel overflow, use [Cloudflare Browser Run](https://developers.cloudflare.com/browser-run/) with [Stagehand](https://docs.stagehand.dev/) for managed interactions when the installed versions and connection support it.
- Use browse.tools or approved overflow runners for tests, post-deploy checks, screenshots, performance measurements and traces. Never open visible personal Chrome for testing or measurement.
- For work that actually needs an existing authenticated session, verify explicit scope, account, origin and target tab first. Apply [computer-use safety](computer-use-safety.md).
- If the preferred runner is unavailable, follow the order above with the same data and isolation limits. Report missing coverage when none qualifies.

## Configure the session

- Check the available [Cloudflare Playwright integration](https://developers.cloudflare.com/browser-run/playwright/), binding, session limits and approved budget. Select a one-shot endpoint for supported stateless tasks.
- Use Stagehand for managed AI interaction. Verify the observed target before acting and check the result independently. Keep private content out of model requests.
- For reproducible suites, use the project runner and [isolated test accounts](https://playwright.dev/docs/auth). Keep stored browser state out of source control and evidence bundles.
- Browser MCP, a Cua browser binding and Playwright can have different session scopes. Inspect the actual connection. Never assume the presence or absence of user cookies from a tool name.
- Use only an approved browser connection. Do not expose a debugging endpoint, change attachment permissions or copy a personal profile. A refused attachment stays refused.

## Verify the outcome

- Follow [E2E expectations](e2e-testing.md) and the [verification loop](verification-loop.md). Record release, environment, URL, browser, viewport, identity type and the observed outcome.
- Verify rendered controls, keyboard access, focus and persistent state after the action. Collect redacted traces for failures. Separate lab measurements from field data.
- Stop on unexpected navigation, access challenges or unclear writes. Use the authorized service API or request the missing user action. Never bypass an access challenge.
- Never submit a real payment card in an automated session. Use synthetic payment methods in an isolated test context.

## Lessons from prior incidents

- A visible Chrome trace interrupted the user’s desktop during a layout investigation. Keep stateless measurement headless.
- An extension accessed an existing tab when a separate attachment method was unavailable. Verify authority for the specific connection and action each time.
