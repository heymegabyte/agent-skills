---
name: local-business-site
description: Directive playbook for service-area local businesses — plumbers, HVAC, salons, dentists, attorneys, accountants, contractors.
when_to_use: When the business has a defined local service area (city/county) and ≤5 fixed locations — trades, professional services, personal services, repair, legal, medical, retail.
---

# Local Business Site Skill

## Goal

Help local searchers reach a real booking flow or call the right location. Test conversion paths and track actual outcomes.

## Above the fold (mandatory)

- Describe the service and city naturally. Use `{service} in {city}` when accurate.
- Subhead: one differentiator (years in business, license number, response-time guarantee, family-owned-since)
- Primary CTA: `Book Now` OR `Call Now` (whichever the trade actually closes on — emergency plumbers → call; salons → book)
- Show current status only with verified hours, timezone and holiday exceptions. Hide stale availability.
- Hero: photo of the actual owner / shop / signage, NEVER stock

## Required pages

- `/` home
- `/services` and a separate page for each distinct service with useful information.
- `/about` + `/team` (with real headshots — never AI-generated)
- `/service-area` with coverage list, optional map and pages for areas with distinct customer needs.
- `/pricing` (transparent ranges when possible; "free estimate" CTA otherwise)
- `/gallery` (before/after for trades, portfolio for visual services)
- `/reviews` with permitted, attributed reviews or a link to the source.
- `/booking` with the verified booking provider and a working fallback.
- `/faq` with original answers to actual inquiries.
- `/contact` with public phone, email and directions to staffed premises only.
- `/insurance` + `/financing` when applicable
- `/blog/{post}` — 5+ evergreen posts (warning signs, how-to-prepare, what-to-expect)
- `/emergency` for trades that handle emergencies — hero is just the phone number, big

## Trust scaffolding (mandatory)

Verify applicability, currency and display permission for each claim. Omit unsupported claims.

- State license number + link to the licensing board's lookup tool
- Insurance carrier name + COI available on request
- Years in business + state-registration confirmation
- BBB rating + link when A or better
- Real owner bio + headshot
- Equipment + brand names used (`We use Milwaukee tools, Rheem water heaters`)
- Trade association memberships (Chamber of Commerce, union, certifications)
- "What we can't fix" disclosure — paradoxically builds trust

## Local SEO (mandatory)

- For public premises, verify visible name, address, phone, coordinates and hours before adding `LocalBusiness`. For service-area businesses, exclude the private address from maps, metadata, images and HTML.
- One `LocalBusiness` block per location if multi-location
- `Service` schema for every service
- `OfferCatalog` for service menu
- Mark up only visible, verified questions. Do not promise search enhancements.
- Avoid self-serving review markup and third-party rating aggregation. Follow [local SEO](../local-seo.md).
- `BreadcrumbList` on every nested route
- Google Business Profile link in footer
- Reject doorway pages that vary only city or service names. Consolidate duplicates.

## Conversion rules

- `data-bcl-phone-click` attr on every `tel:` link (analytics fires)
- `data-bcl-booking-click` on every booking CTA
- `data-bcl-direction-click` on every map link
- Keep mobile contact controls usable without obscuring focused content.
- Verify Turnstile server-side before accepting a lead. Test expired and duplicate tokens.
- "Got a question?" chat widget bottom-right — answers basic FAQ, escalates to phone

## Anti-patterns

- Never invent customer testimonials — show "Reviews coming" + link to Google Business profile until real ones exist
- Never use AI-generated team headshots — solo operator = team page with one person
- Never claim credentials without state-board verification
- Never hide pricing entirely if the trade has transparent ranges
- Never list 24/7 emergency without an actual on-call rotation
- Never use the word "premier", "trusted", "leading", "best-in-class" — banned per copy-writing rule
