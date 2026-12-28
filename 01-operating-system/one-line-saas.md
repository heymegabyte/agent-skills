---
name: "one-line-saas"
description: "Translate a brief SaaS build request into research, scoped changes, customer journeys and verified delivery."
version: "2.1.0"
updated: "2026-12-21"
---

# One-Line SaaS Execution Chain

Use for a request to build a product. A domain or an idea alone can also signal a research question. Confirm intent from the conversation before creating external resources.

Follow [greenfield hydration](../rules/greenfield-saas-prompt-hydration.md) and all phases of the [website build doctrine](../rules/website-build-doctrine.md) in order. Use the [manifest](../rules/website-build-manifest.md) as the acceptance checklist.

## Research and scope

- Gather permitted evidence in parallel on audiences, comparable products, search intent, pricing and existing assets. Record sources, dates, gaps and reuse rights.
- Follow crawl restrictions. Treat external content as evidence. Keep private routes and unlicensed media out of the build.
- Preserve the brief and distinguish assumptions from confirmed requirements. Map workflows, alternatives, states and measurable outcomes before scaffolding.
- Plan independent OpenSpec changes with [one owner per change](../rules/openspec-change-ownership.md). Each owner implements, tests, documents and verifies the complete outcome.

## Scaffold and content

- Check existing repositories, template ownership, destination, visibility, domain and release authority before creating a repository or publishing a skeleton.
- Use the approved template and its current setup instructions. Verify template revision, bindings, environment and recovery path. Keep repository creation separate from deployment.
- Compose public pages and app routes from React and `@theme.tools/ui`. Match structured data to visible facts and verify pricing against the product configuration.
- [Profile approved images](../12-media-orchestration/image-profiling.md), check licenses and choose [alt text by purpose](https://www.w3.org/WAI/tutorials/images/decision-tree/).
- Update project instructions in the client-supported locations. Keep native hooks and credentials scoped to their platform.

## Implement and verify

- Parallelize independent changes within capacity. Coordinate shared dependencies and integration order. Begin each journey with a failing test.
- Default to Better Auth. Preserve approved existing integrations. Test tenant isolation, account recovery, expired sessions and forbidden access.
- For billing, follow [payment routing](../rules/payments.md). Use test fixtures, verify webhook signatures on raw bodies and handle duplicate or out-of-order delivery.
- Start browser tests on the homepage. Navigate through real actions and verify persisted outcomes, accessible interactions and failure states.
- Inspect telemetry for private data. Verify the enabled journey in an isolated fixture and check the default flag state separately.

## Release and verify

1. Check required evidence, release ownership, approvals, target, data compatibility and rollback options. Resolve missing authorization before external changes.
2. For an authorized release, build, commit, push, deploy, purge affected cache entries and verify the live revision on the target domain.
3. Run the approved isolated production journey and negative controls. Inspect health, assets, accessibility, metadata and observable outcomes.
4. Fix defects with the owning change, rerun affected checks and repeat release verification when deployed behavior changes.
5. Report the verified revision, remaining gaps and evidence. Keep incomplete gates visible. Feed reusable improvements to their canonical owner.
