---
last_reviewed: 2026-12-21
superseded_by: null
name: "thin-source-amplification"
priority: 3
pack: "website-build"
triggers:
  - "thin"
  - "no content"
  - "stub"
paths:
  - "org:website_build"
---

# Thin-Source Content Amplification

Use permitted sources to answer real visitor questions. Track each fact's source, retrieval date, scope and approval per `citations.md`.

## Auto-fire triggers

- Check for fewer than ten non-blog routes, fewer than 5,000 words or missing information about services, people or contact.
- Review social-only, new and solo businesses for gaps. A short site can still answer a visitor's question.

## Content floor

Apply `website-completeness-checklist.md` items 47–58. Treat counts as local acceptance criteria.
[Google's guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) sets no preferred word count.
If evidence runs out, record the missing input, request it when necessary and keep that gate open. Never pad a page.

## Amplification phases

### Phase 1 — Industry knowledge

- Use available, reviewed industry material for general education. Verify dates, jurisdiction and source rights.
- Attribute advice to its actual author. Obtain qualified review for high-impact advice before publication.
- Example questions include which accommodations a restaurant offers or which documents a program accepts.
- Confirm answers with the operator. An industry pattern cannot establish an individual service or policy.

### Phase 2 — Geographic and community context

- Check Census ACS geography, vintage, sample uncertainty and population before describing local needs.
- Verify service boundaries with the provider. Keep an accessible text list alongside maps.
- Follow licensing, attribution and storage requirements. A map pin alone cannot establish coverage.

### Phase 3 — Peer comparison

- Compare permitted competitor pages for unanswered questions. Respect platform and API terms.
- If only a competitor offers emergency service, ask the operator privately. Omit the offer everywhere until verified.
- Write original answers from approved information. Never reuse a peer's credentials or testimonials.

### Phase 4 — Public data

- Match the entity and jurisdiction to current licensing records. Recheck status and expiry before publishing.
- Distinguish registration date from years operating. Label the reporting period for public financials.
- Verify archive rights and currency. Exclude irrelevant personal addresses, agent details and document images.

### Phase 5 — Real questions

- Derive questions from permitted search insights, support requests and interviews. Remove identifying details.
- Cite current answers, make accordion controls keyboard accessible and keep visible answers consistent with JSON-LD.
- Use `FAQPage` for genuine FAQs per the checklist. Google [retired FAQ rich results](https://developers.google.com/search/updates).

### Phase 6 — Programmatic SEO

- Evaluate each service, locale and intent combination for a distinct need and verifiable local value.
- Consolidate redundant pages. Check [scaled content and doorway policies](https://developers.google.com/search/docs/essentials/spam-policies).
- Check titles, descriptions, main headings, route canonicals, evidence and links. Compare rendered bodies for near duplicates.

### Phase 7 — Owner voice

- Obtain permission to use interviews or recordings. Confirm quotations and first-person claims with the speaker.
- Keep paraphrases outside quotation marks. Avoid attributing generated text or synthetic recordings to a real person without approval.

### Phase 8 — Trust

- Verify licensing, insurance, affiliations, named brands, process steps and service limits independently.
- Omit missing reviews and endorsements. Never invent launch dates, employees, awards, partners or customer experiences.
- Label illustrative imagery. Use authentic records for timelines, teams, testimonials and before-and-after examples.

### Phase 9 — Educational resources

- Offer a practical checklist or guide with an accessible HTML equivalent. Verify PDF tags, reading order and working links.
- Use Amazon SES for requested transactional delivery. Collect separate permission for Listmonk newsletters with double opt-in.
- Test delivery using authorized test addresses and verify that requesting a resource alone creates no subscription.

### Phase 10 — Cross-channel reuse

- Adapt approved facts into requested social, print and email drafts. Verify links, QR destinations, dates and disclosures.
- Check rights and publication authority separately for each channel. Propagate corrections and withdrawals.

## Owner confirmation and release

- Record claim, source, approver, scope, date and expiry in private review artifacts such as `_owner-review.pdf`.
- Keep `industry-default` material in authenticated preview. Exclude it at generation from public HTML, APIs, feeds, search, sitemaps, PDFs and JSON-LD.
- Use `owner-verified` only after explicit confirmation of that claim. Keep required independent checks for regulated or third-party claims.
- Test anonymous responses and generated outputs with a unique preview marker. A CSS rule or confidence attribute cannot enforce access.
- Recheck approved facts after edits. Remove stale copies from caches and downstream exports before declaring withdrawal complete.

## Content interlinking

- Use descriptive links to real related pages. Check crawlability, redirects, broken destinations and orphan routes.
- Include authoritative citations near claims. Keep navigation useful without a link quota.

## Structured data

- Match markup to visible facts. Use accurate `WebPage`, `LocalBusiness`, `Service`, `OfferCatalog` and `BreadcrumbList` types as applicable.
- Verify addresses, prices and hours. Check [review eligibility](https://developers.google.com/search/docs/appearance/structured-data/review-snippet) separately.
- Compare rendered text and markup. Test supported types with the Rich Results Test. Eligibility cannot guarantee display.

## Corpus maintenance

- Store reusable questions, definitions and outlines by vertical with provenance, revision and review date.
- Keep organization-specific answers separate. Do not transfer approvals, equipment claims or operating procedures between clients.
