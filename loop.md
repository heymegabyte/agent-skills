# Website verification loop

Use the active project's release policy and [[loop-driven-development]]. Record the requested journeys, acceptance criteria, owner, pass limit, time budget and starting revision before making changes.

## Check the baseline

- Check the live version and any active deployment before publishing. Preserve the rollback target and respect release ownership.
- Run the project's Playwright journeys at all six required breakpoints. Start at the homepage, use authorized test data and verify persistent effects.
- Capture each affected state and inspect screenshots with an approved visual reviewer. Record the rubric, viewport, observed issue and supporting evidence.
- Run automated accessibility checks and manually test keyboard navigation, focus, reading order and zoom. Apply the project's SEO and performance gates to relevant pages.
- Inspect placeholder and disabled-state matches in context. Keep intentional empty states, consent gates, permissions and disabled feature flags intact.

## Repair and verify

1. Reproduce confirmed defects, check related components and assign one owner per independent fix. Run a failing regression before implementation.
2. Verify fixes locally, repeat affected journeys and compare visual results against the baseline. Preserve review findings even when a numeric score passes.
3. Follow authorized deployment, cache and recovery procedures. Check the running revision before repeating production journeys and evaluating the release.
4. Close only with evidence for every required outcome. At a local limit record unresolved gaps, active jobs and a resume step. Leave persistent goal status to the controlling host.
