## Why

Five verification profiles assume a user-level Playwright server. Two other agents reference superseded or unrelated GitHub integrations. The inventory exits successfully on ambiguous or partial matches, allowing registration drift to appear healthy.

## What Changes

- Make unresolved named servers fail the inventory while retaining status rows.
- Use the project's pinned Playwright suite for browser evidence, with explicit incomplete outcomes when unavailable.
- Select the canonical GitHub issue search route for incident response and remove unrelated repository search privileges from the resource broker.

## Capabilities

### New Capabilities

- `verify-agent-integration-routes` checks declarations and evidence requirements for portable reviewers.

## Impact

Changes the exit status for prefix-only matches and updates agent profiles. No plugins, credentials or hosted services are provisioned.
