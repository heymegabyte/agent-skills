---
name: "Launch Day Sequence"
version: "2.0.0"
updated: "2026-12-14"
description: "Verify a public site release and its journeys before announcing it. Check discovery, monitoring, recovery and delivery separately."
---

# Launch Day Sequence

## Prepare the candidate

- Record the approved canonical origin, public routes, redirect targets, critical journeys, rollback owner and last verified artifact. Document the release criteria and applicable consent requirements.
- Build from the committed main revision with locked dependencies. Link the source revision, artifact digest, configuration and shared package versions to one release ID.
- Run the project’s local gates. Test form errors, duplicate requests and successful persistence. Inspect media, legal links, policy headers and copy for broken or unfinished content.
- Check the web manifest, install icons, applicable narrow and wide screenshots and 1200 × 630 social preview. Include only truthful structured data that matches visible content.
- Prepare the README, support contacts and approved attribution. Verify installation steps and badge links. Keep any optional surprises accessible and outside required tasks.

## Deploy and verify

Hold one per-app release lease through verification or recovery. Run the project’s approved release command once. Record the provider deployment and serving version separately. This example assumes a single version serving all traffic. For a gradual rollout, verify each cohort before final promotion.

1. **Purge.** Invalidate changed CDN variants, including custom cache keys. Require HTTP and API success. Verify refreshed content with a bounded deadline.
2. **Edge.** Check the live origin, readiness JSON, changed pages, manifest, icons and preview images for exact status, media type, content and expected revision. Verify redirects and a real missing page. Exercise server failures in isolated fixtures.
3. **Journeys.** Start at the homepage in each configured Playwright browser project. Use a synthetic tenant and verify persisted outcomes. Disable real charges and external sends. Prove an incorrect result fails the test.
4. **Quality.** Check all six project viewports, visual baselines, keyboard operation, accessibility, SEO and Lighthouse thresholds. Record browser versions and traces. Treat missing required results as failures.
5. **Discovery.** Evaluate robots rules for the actual agent and path. Inspect indexing directives, canonical URLs and reciprocal locale links. Parse the full sitemap and child maps. Check each listed URL against the public route inventory and its live response.
6. **Monitoring.** Verify the external probe, alert route and baseline error and latency signals. Observe the agreed traffic window. Investigate unexplained regressions before proceeding.
7. **Readback.** Recheck the active deployment, traffic allocation and serving version after the observations. A different deployment invalidates the run even when it reuses the same artifact.

## Decide from the evidence

Use one record per stage from trusted verifiers. Each record carries the observed origin, provider deployment ID, release ID, stage name, completion time, boolean result and an evidence reference. Verify referenced artifacts independently. Aggregate a stage only after all required checks pass.

Pass the planned identity, deployment time, current time and maximum observation age in integer milliseconds. Use one clock for completion timestamps. An expired observation needs a new run.

```js
export function ready(plan, records) {
  const stages = new Set(['purge', 'edge', 'journeys', 'quality', 'discovery', 'monitoring', 'readback']);
  const identity = ['origin', 'deployment', 'release'];
  const valid = value => typeof value === 'string' && value.trim().length > 0;
  const time = value => Number.isSafeInteger(value) && value >= 0;
  if (!identity.every(key => valid(plan?.[key])) || !Array.isArray(records) ||
      records.length !== stages.size || !time(plan.deployedAt) || !time(plan.now) ||
      !time(plan.maxAge) || !plan.maxAge) return false;

  const times = new Map();
  for (const row of records) {
    if (!stages.delete(row?.name) || row.passed !== true || !valid(row.evidence) ||
        !identity.every(key => row[key] === plan[key]) || !time(row.at) ||
        row.at < plan.deployedAt || row.at > plan.now || plan.now - row.at > plan.maxAge) return false;
    times.set(row.name, row.at);
  }
  return times.get('purge') <= times.get('edge') &&
    ['journeys', 'quality', 'discovery', 'monitoring'].every(name => times.get(name) >= times.get('edge')) &&
    times.get('readback') === Math.max(...times.values());
}
```

On failure, hold announcements and record the failed stage. Investigate stale observations separately from confirmed regressions. Recover under the lease with a compatible prior Worker or a forward fix. Worker rollback leaves stored data in place. Repeat the purge and checks for the recovery deployment.

## Submit the sitemap

Advertise the absolute sitemap URL in robots.txt. Use the Search Console report or authorized [Sitemaps API](https://developers.google.com/webmaster-tools/v1/sitemaps/submit). Confirm the exact property in the account first.

This helper constructs a request for an HTTPS root URL-prefix property with a root sitemap. It performs no network I/O. For path-scoped properties, domain properties or other sitemap locations, use their registered identifiers and verified feed URL separately.

```js
export function submission(property) {
  const root = new URL(property);
  if (root.protocol !== 'https:' || property !== root.origin + '/') throw Error('Expected HTTPS root property');
  const feed = new URL('/sitemap.xml', root);
  const base = 'https://www.googleapis.com/webmasters/v3/sites/';
  return { method: 'PUT', url: base + encodeURIComponent(property) + '/sitemaps/' + encodeURIComponent(feed.href) };
}
```

Use the approved client with no request body. Record the response and check processing and errors separately. Submission cannot guarantee indexing.

## Publish approved communications

- Require release readiness and channel-specific authorization. Recheck the active release before dispatch. Hold scheduled items if the deployment changes.
- Apply approved GitHub description, homepage and topics to the named repository. Read the fields back. Verify README and footer credits against the actual project and brand agreement.
- In Postiz, confirm the destination integration, content, image and schedule in a draft. Use substantiated counts, permitted testimonials and accurate authorship. Preview the live link.
- For bulk announcements, test the Listmonk campaign with designated recipients. Confirm list selection, consent, suppression and unsubscribe handling before dispatch. Keep transactional messages on the separate SES path.
- For approved Slack, Discord and Zapier destinations, check downstream effects. Deduplicate by release, destination and message version. Resolve uncertain acknowledgments against provider history before retrying.

## Close the launch

Record the origin, source, release and deployment IDs, observation times, evidence links, recovery state and remaining risks. Distinguish verified production from pending discovery or communications. Report each channel’s strongest observed state, such as queued, accepted, published or delivered. Include the next monitoring check and responsible owner.
