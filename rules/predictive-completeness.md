---
name: "predictive-completeness"
last_reviewed: 2026-09-27
superseded_by: null
priority: 3
pack: "website-build"
triggers:
  - "anticipate missing user journeys"
  - "predict missing requirements"
---

# Predictive Completeness

Identify the full workflow behind a brief request. Use current evidence to resolve reversible details and preserve the user's stated limits.

## Plan before building

- Inventory explicit requirements, exclusions, governing decisions and acceptance criteria. For builds, keep the prediction in `_prediction.md` or the project’s existing planning artifact.
- Enumerate routes, users, data, state changes, permissions, failure modes and delivery dependencies. Check real usage before assuming an extension belongs.
- For version updates, inspect the actual dependency matrix, lockfiles and provider support. Verify compatibility before applying upgrades.
- Concise wording can coexist with broad implementation. Respect explicit limits on time, scope and deliverables.
- Trace each required outcome to a test or observable result. Keep inferred opportunities distinct from the user's acceptance criteria.

## Predictable extensions

- Cover empty, loading, success, error, offline, limit and authorization states where applicable. Use RFC 9457 for supported HTTP problem responses.
- For website builds, test the six breakpoints, WCAG 2.2 AA, accessible controls, localized content, public indexing and offline behavior under project policy.
- Apply [[gorgeous-by-default]] and verify actual rendered states. Use approved AI capabilities where they solve a user problem.
- Apply [[feature-flags]], verify production through the authorized rail and check recovery before claiming delivery.
- Deliver the justified improvements identified by [[extra-mile]] and [[auto-integrate-recs]] within the existing grant.

## The learning loop

- A follow-up may reveal an omitted requirement, changed circumstances or a new preference. Verify the cause before changing a rule.
- Apply selections and exclusions to the current list. Record a transferable lesson under [[prompt-as-training-signal]] when evidence supports it.

## Anti-patterns

Avoid treating an inferred wish list as permission, presenting an unverified scaffold as a working feature or marking a required journey complete because a file exists.

## Cross-links

- `#predict` (kernel anchor) · `[[prompt-as-training-signal]]` (the learning loop) ·
  `[[website-build-doctrine]]` (Phase -0.5 scope-lock) · `[[extra-mile]]` · `[[auto-integrate-recs]]` ·
  `[[gorgeous-by-default]]` · `[[embarrassingly-easy-to-use]]` · `[[monitor-orchestration]]`.
