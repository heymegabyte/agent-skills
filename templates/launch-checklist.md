# Launch Day Checklist

Use the [launch sequence](../08-deploy-and-runtime-verification/launch-day-sequence.md) for a single-version public release. Record exclusions with reasons before release. Keep all seven stages mandatory.

## Candidate and recovery

- [ ] Record owner, lease, approved origin, source revision, artifact digest, release ID, intended routes and observation window.
- [ ] Confirm DNS, HTTPS certificate, canonical redirects, custom domain, mixed-content checks and approved transport policy.
- [ ] Verify the rollback artifact, configuration and compatible migrations. Check recovery evidence for D1, R2 and KV where used. Protect private backups.
- [ ] Check approved privacy, terms, accessibility and support pages. Verify consent changes, suppression and deletion workflows where applicable.
- [ ] Pass the local project gates. Deploy once under the lease. Record the provider deployment ID, serving version and deployment time.

## Stage purge

- [ ] Verify purge results for changed cache variants. Compare response headers with cache policy. Reserve long immutable caching for versioned assets.

## Stage edge

- [ ] Check production release identity and readiness JSON at `/api/health` on the canonical host. Reject a generic HTML success page.
- [ ] Verify status, content, headers and versions on changed routes, redirects and missing-page controls across required regions.
- [ ] Check the manifest, `/og.png`, `/favicon.svg`, `/apple-touch-icon.png`, install icons and preview metadata.

## Stage journeys

- [ ] Start at the homepage with an isolated synthetic user. Exercise the primary flow, account lifecycle and contact form. Verify persisted results and an expected failure.
- [ ] Check validation, duplicate submission, timeout recovery and approved test mailbox delivery. Use isolated payment fixtures without real charges.

## Stage quality

- [ ] Run configured browser projects and six viewports. Require visual review ≥9/10, no console errors, keyboard completion and zero axe violations.
- [ ] Record Lighthouse Performance ≥90 and accessibility, SEO and best practices each ≥95. Require the project SEO checks. Attach reports.
- [ ] Record interaction measurements and track field INP at the 75th percentile against 200 ms. Label unavailable field data explicitly.

## Stage discovery

- [ ] Verify effective robots rules, indexing directives, canonicals, locale links, visible structured data and all sitemap children against approved public routes.
- [ ] Inspect link previews and applicable rich result types. Record Search Console and Bing submissions and processing separately after verification.

## Stage monitoring

- [ ] Verify uptime alerts, server-side Sentry, traces, error rates and latency over the agreed window. Confirm the on-call destination.
- [ ] Check synthetic conversion events in configured PostHog and GA4 properties under the correct consent state. Verify excluded events stay absent.

## Stage readback

- [ ] Reconfirm full traffic, origin, deployment, release and serving version. Check evidence freshness and run the guide’s decision helper.
- [ ] On failure, stop communications. Record investigation or recovery under the same lease and reverify before closing.

## Approved communications

- [ ] Recheck release and channel approval. Verify GitHub metadata, README and social preview. Publish reviewed Postiz drafts to approved destinations only.
- [ ] Verify Listmonk test delivery, consent and suppression before a bulk send. Record separate provider and destination outcomes for notifications.

## Follow-up

- [ ] Within one hour, repeat the primary flow with a fresh profile and check a physical phone. Recheck errors, delivery and analytics.
- [ ] Within one day, inspect search processing, applicable local business listings, signup and conversion funnels. Plan experiments only with a defined metric and sufficient traffic.
- [ ] Update the project instructions, architecture notes, README, actual release changelog and public API docs. Track unresolved items with owners.

## Launch log

Use one stage record per run with `origin`, `deployment`, `release`, `name`, `at` in epoch milliseconds, `passed` as a boolean and `evidence` as a reference. Keep prior runs for comparison.

| Run | Verified release or recovery | Discovery | Channel outcomes | Issue and resolution | Owner and next check |
| --- | --- | --- | --- | --- | --- |
| Pending | Pending | Pending | Pending | Pending | Pending |
