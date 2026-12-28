# Acceptance Criteria Template

Identify the change, owner, tested revision, environment and target journey. Record a result and evidence per applicable check. Explain exclusions. Missing or blocked checks remain open.

## Core Functionality

- [ ] Start at the homepage, complete the primary task and verify the resulting record after reload.
- [ ] Exercise sign-in, sign-out, expiration, account recovery and access denial where applicable.
- [ ] Use isolated billing fixtures and test credentials. Check success, cancellation, duplicate events and failed payment.
- [ ] Verify contact handling with a delivery sink, including validation and provider failure.
- [ ] Confirm `GET /api/health` returns expected JSON. Check an unknown API path returns 404.

## Visual and Responsive

- [ ] Test 320, 375, 768, 1024, 1440 and 1920 CSS pixels. Record browser, viewport, device scale and route.
- [ ] Inspect keyboard focus, zoom, long text, scrolling, touch controls and reduced motion.
- [ ] Check loading, empty, populated, disabled, error and retry states. Include other supported component states and dark theme.

## Performance

- [ ] Apply the project Lighthouse gates. Default floors are 90 for performance and 95 each for accessibility, best practices and SEO.
- [ ] Record device, throttling, route, build and repeated lab results. Check layout stability while assets load.
- [ ] Report field LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 at the 75th percentile by device class. Mark missing field data unavailable.

## Accessibility

- [ ] Run axe across routes and interactive states with zero violations. Perform manual WCAG 2.2 AA checks as well.
- [ ] Verify keyboard operation, visible unobscured focus, skip links, landmarks, screen-reader reading order and form errors.
- [ ] Check text contrast including the large-text exception. Provide meaningful alternatives for informative images and `alt=""` for decorative images.

## SEO

- [ ] Check public page titles, summaries, headings, canonical URLs and social previews against visible content.
- [ ] Use accurate structured data only where supported. Check robots and sitemap policy and exclude private content.
- [ ] Test direct requests, redirects, missing paths and internal links.

## Security and Integration

- [ ] Enforce role and tenant checks, server-side validation, session expiry and anti-abuse controls. Test denied requests with synthetic accounts.
- [ ] Verify HTTPS, CSP and required headers. Check that bundles, responses and logs exclude credentials.
- [ ] Verify consent and redaction in analytics and error reporting. Check disabled flags and upstream failures.
- [ ] Verify install and offline behavior where applicable. Keep private responses out of shared caches.

## Test Coverage

- [ ] Link acceptance cases to unit, integration, browser and recovery tests. Include invalid, boundary, duplicate and timeout cases.
- [ ] Record browser engines actually tested. Keep WebKit and Safari results separate.
- [ ] Check the verifier against a known failure. A coverage percentage alone cannot establish correctness.

## Sign-Off

| Check | Status | Revision and evidence | Verified by | Date |
|---|---|---|---|---|
| Applicable gates | Pending | [report] | [owner] | [UTC] |
| Primary user outcome | Pending | [record or trace] | [reviewer] | [UTC] |
| Release authority and recovery | Pending | [approval and rollback] | [owner] | [UTC] |
| Running revision and live outcome | Pending | [release and readback] | [reviewer] | [UTC] |
