# Content linking reference

Reviewed 2026-11-09 against Google Search Central link practices, spam policy, outbound-link qualification and canonical guidance; WCAG 2.2 link-purpose guidance; and MDN's anchor reference.

## Link plan template

Store editorial metadata beside the draft or in its workflow record, never in rendered article prose.

```yaml
linkPlan:
  currentProductId: product-id
  destinations:
    - text: Product or task anchor
      url: https://verified.example/relevant-path
      purpose: overview | evidence | prerequisite | demo | docs | pricing | next-step | related
      placement: section-id
      ownershipDisclosure: required | not-required
  incomingLinks:
    - source: /relevant-existing-page
      reason: Why its readers need this page
  unresolved: []
```

## Review report template

```yaml
linkReview:
  destinations: []
  purposes: []
  unlinkedMentions: []
  exceptions: []
  brokenLinks: []
  brokenFragments: []
  missingIncomingLinks: []
  unresolvedProducts: []
  verdict: pass | fail | blocked
```

## Thirty-requirement implementation map

1. Registry: `config/product-url-registry.json` plus `validate-registry`.
2. Every mention: canonical rule plus audit coverage of visible Markdown/MDX text.
3. Intent: registry deep-link purposes and editorial review.
4. Relevance/ownership: plan and review fields.
5. Plan first: `linkPlan` template and blog workflow stage.
6. Adjacent evidence: canonical rule and citation workflow.
7. Actionable resources: canonical rule and plan purposes.
8. Prerequisites/definitions: canonical rule and plan purposes.
9. Multimedia context: canonical rule and review.
10. Meaningful anchors: audit flags generic anchors; human review handles context.
11. Topic hubs: site-structure review and refresh backlog.
12. Related articles: purpose-bearing plan entries.
13. Orphans: `discoverable` plus `linkPlan.incomingLinks` gate.
14. Older content: refresh workflow requires focused backlink candidates.
15. Next steps: plan purpose and release review.
16. Navigation/archives: release checklist and browser journey.
17. Section links: local fragment validator and stable-ID review.
18. Canonical destinations: registry URL validation; no shorteners or tracking variants.
19. Migrations: explicit registry migrations and replacement validation.
20. Language/access: registry notes plus review disclosure.
21. Real links: rendered-HTML release check; no click-handler substitute.
22. Accessibility: anchor labels, focus, card structure, and browser keyboard check.
23. Browser behavior: same-tab default and protected justified new tabs.
24. Relationship qualifiers: sponsored/UGC fixtures and review.
25. No count targets: canonical prohibition.
26. Shared components: Theme.Tools integration dependency, not duplicated here.
27. Context-aware repeatability: protected-span parser, collision checks, and idempotence test.
28. Destinations/fragments: deterministic local checks plus bounded external mode.
29. Analytics: bounded purpose metadata; no internal campaign tags.
30. Continuous maintenance: content refresh workflow and prioritized audit backlog.

## Technical review rules

- Eligible: reader-visible prose, list items, table cells, captions, callouts, and non-permalink heading text.
- Protected: YAML frontmatter, code fences, inline code, raw URLs, link destinations, existing anchors, HTML comments, JSX/HTML attributes, image alt text, and exact quotations.
- Existing links count only when the resolved registered product and destination agree. A product label linked to another product fails.
- Auto-fix only a unique active alias with one verified destination. Ambiguity, lifecycle uncertainty, quotes, and product-host self-reference require review.
- Run local route/fragment checks on every changed-content gate. Run network checks separately; classify authentication, throttling, bot challenges, DNS, timeout, and confirmed missing states.
- A successful response verifies reachability, not contextual relevance. Registry verification also requires authoritative project ownership/configuration and editorial inspection.

## Shared component integration

- Product reference: semantic anchor, product ID, destination purpose, optional ownership disclosure.
- Citation: claim/source adjacency and accessible return navigation.
- Related reading: destination plus explicit reason, not tag similarity alone.
- Breadcrumbs: crawlable anchors and `BreadcrumbList` parity.
- CTA: descriptive action and disclosed access/download requirements.
- Keep these contracts in Theme.Tools when that repository is authorized. This repository owns policy and evaluation fixtures only.

## Analytics contract

- Fields: source page ID, canonical destination, placement ID, purpose, internal/external, and product ID when applicable.
- Use bounded enumerations for placement and purpose. Do not block navigation or include personal data.
- Measure task continuation and destination success where available; clicks and link counts do not prove reader value or SEO improvement.

## Primary references

- Google, [link best practices](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).
- Google, [spam policies: link spam](https://developers.google.com/search/docs/essentials/spam-policies#link-spam).
- Google, [qualify outbound links](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links).
- Google, [canonical URL guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- W3C, [WCAG 2.2 link purpose in context](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html).
- MDN, [`<a>` element reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a).
