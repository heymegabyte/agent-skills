---
name: "small-business-mode"
description: "Build a local storefront or service-area website with verified contact details, relevant services, accessible booking and owner-managed updates."
updated: "2026-12-13"
---

# Small-Business Mode

Help customers confirm what a business offers, where it operates and how to reach it. Start with the primary customer action and the information needed to choose it.

## Trigger Phrases

- Use this mode for a storefront, local professional practice, restaurant, trade or business that visits customers. Confirm the operating model from the brief and public business records.
- Treat a Places category as a lead. A domain name or category alone cannot establish whether customers visit the premises. Follow [business representation guidance](https://support.google.com/business/answer/3038177).

## Required Pre-Research

- Compare owner-approved details, the existing site and current public listings. Record sources, dates and unresolved discrepancies. Withhold uncertain details and continue independent work.
- When available, use [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details) with the smallest useful field mask. Check availability, billing and [content restrictions](https://developers.google.com/maps/documentation/places/web-service/policies) before retrieval or retention.
- Use [Nearby Search](https://developers.google.com/maps/documentation/places/web-service/nearby-search) for relevant peers when authorized. Verify service scope and public pricing directly. Do not infer the owner's prices from competitors.

### Research contract

Set `mode` to `local-business`. The following private research example describes a fictional mobile business.

```json
{
  "mode": "local-business",
  "business": {
    "name": "Pine & Elm",
    "formatted_phone_number": "+1 212 555 0142",
    "service_area_only": true,
    "service_area": "North Bay"
  }
}
```

- Storefronts and hybrids use a verified public `formatted_address`. They may omit `service_area_only` or set it to false. Verify public hours and holiday exceptions.
- For [service-area businesses](https://support.google.com/business/answer/9157481) without a public storefront, use a boolean true and a public area label. Omit private streets, pins and coordinates from generated content.
- Keep `_research.json` outside the published directory. Never collect a private address just to exercise a validator.

## Mandatory Page Inventory

- Preserve existing valuable routes and plan approved redirects. Start with home, services or menu, business information and contact.
- Add individual services and locations when each has a distinct purpose and enough verified information. Publish staff profiles, prices, reviews and photos only with permission.
- Answer actual customer questions. Retain useful archives and galleries with cleared media. Follow [people-first content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) instead of filling route or word quotas.

## NAP Authority

- Run `node "$HOME/.agents/skills/site-generation/validate-nap-consistency.mjs" .` in the built project. Check the public business name, address or area, and phone in each public page body.
- This single-business check handles ordinary punctuation and an optional North American country prefix. For multiple branches or numbers, validate each location against its own approved record.
- It checks static text and recognizable map queries. Verify visible text, actual destinations and map pins in a browser. Inspect generated assets, metadata and structured data separately for private information.

### Hyperlinks

- Use international dialing links such as `tel:+12125550142` with a readable label. Use a published mailbox for email links.
- Link public directions using [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Encode the query and verify the destination. Offer an area description for mobile services.

## Conversion Surfaces

### Primary action

Choose one clear action such as placing an order, requesting a quote or reserving an appointment. Honor existing approved booking destinations. Show fees, timing and cancellation terms before confirmation.

### Sticky mobile bottom bar

Use a sticky action only when useful. Verify it leaves content and [keyboard focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) at narrow widths and zoom. Offer directions only to public locations.

### Conversion tracking

Separate clicks from successful outcomes. Count a [lead](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#generate_lead) only after acceptance. Apply consent controls and exclude visitor contact details and message bodies.

### Map widget

Use an authorized [map embed](https://developers.google.com/maps/documentation/embed/embedding-map) only for public locations. Give the frame a descriptive title. Keep address text and a directions link usable if the embed fails.

## Trust Stack

- Verify founding dates, current qualifications and affiliations. Use approved staff photos and link press coverage to its source.
- Use authorized reviews with required attribution. Avoid selecting only positive ratings. Follow [review policy](https://developers.google.com/search/docs/appearance/structured-data/review-snippet) and exclude imported ratings from structured data.

## Copy Voice

Use familiar language and specific service details. Explain form outcomes and realistic response times. State a response guarantee only when the business has confirmed it.

## Stripe-First Booking and Donations

- Where a deposit is required, hold the selected slot before starting Stripe Checkout. Confirm the amount, currency, terms and intended booking.
- Use [server-side payment events](https://docs.stripe.com/payments/existing-customers?platform=web&ui=stripe-hosted). Confirm payment state and process each booking once. Handle duplicate notifications, delayed outcomes and expired holds.
- Test successful payment, cancellation, payment failure and a conflicting reservation in a sandbox. For donations, verify the recipient and one-time or recurring choice. Never charge a live customer during checks.

## Owner-Editable Content

Keep owner-approved data in the existing content system. Record who can publish each field, how to preview updates and how to roll them back. Verify changed hours, pricing and booking links on the live revision.

## Performance Budget

Deliver core contact details in initial HTML. Optimize the primary image and defer optional embeds. Apply the project performance and accessibility gates in [quality gates](quality-gates.md).

## Local SEO Stack

### Per-route metadata

Write unique titles and descriptions reflecting actual services. Include locality when it helps visitors. Verify direct page loads and client navigation.

### Schema.org

Choose the most specific appropriate [LocalBusiness](https://developers.google.com/search/docs/appearance/structured-data/local-business) type. Use only public facts. Omit unsupported fields even when that limits eligibility for a search feature.

### Other files

Include canonical, indexable pages in the [sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Use reliable modification dates. Verify robots rules against the intended public inventory.

## Acceptance Gate

1. Compare published contact information with owner-approved records and run all applicable static checks.
2. Exercise a homepage-to-contact journey with approved test data. Confirm delivery to the intended test destination.
3. Check the mobile layout, keyboard access, service-area privacy and unavailable map or booking integrations.
4. Exercise stale availability, expired form tokens and duplicate submissions. Keep user input available on retry and count a booking only after provider confirmation.
5. Verify the live revision, redirects and source fidelity. Record unresolved issues with their affected routes.
