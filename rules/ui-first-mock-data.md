---
last_reviewed: 2026-10-06
superseded_by: null
name: 'ui-first-mock-data'
priority: 2
pack: 'frontend'
triggers:
  - 'ui first'
  - 'mock data'
  - 'test data'
  - 'fixtures'
  - 'build the ui'
paths:
  - '**/pages/**'
  - '**/components/**'
  - '**/*.component.ts'
---

# UI-First, Mock-Data-First Development

Build the full interface with isolated synthetic fixtures, then verify the same journeys against the real provider in an approved test environment.

> Brian directive 2026-10-06. Invest MORE up-front in fully developing the UI — every surface,
> every state — backed by realistic MOCK/TEST DATA, BEFORE (or in parallel with) wiring real
> backends. A surface should look + feel complete + demoable on the FIRST pass, even when its
> backend is thin or absent. Then wire the real data behind the already-finished UI.
> Applies `[[first-time-excellence]]` and `[[theme-tools-canonical-components]]` to UI-first delivery.

## Default sequencing

For product work with a user-visible surface, complete the approved UI and its meaningful states
first (or as the first dependency-closed vertical slice), then deepen hidden implementation behind
the same contract. This is the default work-selection preference across repositories, not only when
the prompt explicitly mentions frontend work. It does not bypass security or data
dependencies, truthful evidence, production safeguards, or external-action authority. When one of
those constraints blocks the UI, finish every independent UI state and record the exact blocker.

## Why

- A fixture-backed UI lets reviewers try the whole journey while backend work proceeds.
- Model each state explicitly. Successful fixtures alone cannot verify real permissions, latency or persistence.

## Do

- Use deterministic synthetic names, dates, amounts and statuses. Include enough rows for pagination, scrolling and dense layouts.
- Cover empty, loading, partial, populated, error, offline, retry, permission and boundary states. Test long labels and duplicate actions.
- Validate fixture and real responses with the same Zod schemas. Select the provider centrally and isolate caches by provider and tenant.
- Register list, detail, child and settings requests explicitly. Reuse canonical IDs and test missing records and unknown routes.
- Block unexpected requests before network access. Match origin, method, path and relevant query parameters. Never fall through to live APIs.
- In Playwright, intercept requests before navigation and block service workers for interception tests. Verify service worker behavior separately.
- Walk from the homepage to each destination. Confirm the DEMO badge and inspect responses, transport failures and console errors.
- Fail on unexpected 4xx or 5xx responses even when no toast appears. HTTP error responses can complete without a request failure event.
- In negative cases, assert the exact expected status, visible explanation and recovery path. Keep unexpected failures visible.

## Don't

- Never copy customer records, secrets or production sessions into fixtures. Keep demo writes local and disable real side effects.
- Do not enable fixtures through an untrusted query parameter. Default production to the real provider and isolate explicitly authorized demos.
- Never treat fixture success as live verification. Test the real provider using isolated accounts and verify persistence after reload.

## projectsites.dev application

- Cover admin sections, the `/create` to `/waiting` flow and generated-site previews with the same fixture contracts.
- Check current service and cache boundaries in the project checkout. Verify each provider independently before switching modes.
