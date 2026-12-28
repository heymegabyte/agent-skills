---
name: "domain-features"
description: "Choose site features for 18 organization profiles. Verify facts, actions, structured data, booking and donation behavior before publication."
updated: "2026-12-14"
---

# Domain features

Use verified services and visitor tasks to select features. A profile is a set of questions to investigate. A checked box requires evidence from the actual release.

## Feature loading

1. Confirm the organization, services, jurisdiction, languages and existing destinations with the owner. Record unresolved classification in the brief. Never infer a storefront from a domain name.
2. Map each confirmed task to a route, source, owner, fallback and acceptance check. Combine relevant profiles for mixed businesses and reconcile the [page inventory](page-set-expansion.md).
3. Compose React 19 and Vite with `@theme.tools/ui` and the [site template](template-system.md). Put new product features behind the [project flag defaults](../rules/feature-flags.md). Test disabled and enabled behavior.
4. Start at the homepage and reach each advertised outcome. Follow the [quality gates](quality-gates.md) across six sizes. Confirm the destination, visible result and expected failure state.

## Shared checks

### Discovery and structured data

- List public, canonical, indexable URLs in the sitemap. Use `lastmod` for significant changes. Check crawler rules and publication status separately. Keep private records out of public builds.
- Use descriptive internal links, a canonical URL and visible breadcrumbs where appropriate. Check the [social card](../12-media-orchestration/og-card-pipeline.md) and preview text for each route.
- Answer real questions in ordinary language and cite primary sources. Avoid fixed answer lengths and location pages that merely swap city names.
- Describe the actual organization, website and page using accurate JSON-LD. Add relevant types only for visible content, including `BreadcrumbList` for a real trail and `FAQPage` for genuine published answers.
- Google retired the [sitelinks search box](https://developers.google.com/search/blog/2024/10/sitelinks-search-box) and [FAQ rich results](https://developers.google.com/search/updates). Neither justifies a mandatory markup quota.
- Run `validate-jsonld-schema.mjs` on the build. Check vocabulary with Schema Markup Validator and supported Google features with Rich Results Test. Verify visible values and links separately.

### Installation and availability

- Check the manifest, icons, install flow and offline fallback using the [build guide](build-prompts.md) and [media inventory](media-acquisition.md).
- Exercise launch, offline reload, reconnection and updates on supported browsers. Offer a normal web path. Show stale status and require fresh availability before booking or paying.

### Trust and reviews

- Confirm each certification, badge, award, business date, social profile and comparison against a dated record. Obtain publication rights and remove expired or withdrawn items.
- For Google Places, follow [display and attribution rules](https://developers.google.com/maps/documentation/places/web-service/policies). Show the actual source, rating, count and required author credits together.
- Treat excerpts as selected reviews. Avoid invented averages, suppressed criticism and unsupported testimonials. Obtain permission for quotes and photos. Provide controls for any carousel.
- Match [local business records](local-seo.md) with the public site. Keep private addresses private. Exclude self-serving review stars from local business and organization search markup.

### Contact and communication

- Offer verified phone, email, text, WhatsApp and map links only on supported channels. Use a confirmed international number, public destination and encoded directions. Provide a text alternative to a map.
- Display local hours with time zone and holiday exceptions. Confirm an after-hours service and its coverage before showing a callout. Hide an uncertain open status.
- Validate forms with Zod on the Worker and verify Turnstile server-side when configured. Retain entries after recoverable errors. Check receipt through Amazon SES for transactional mail.
- Separate Listmonk newsletter consent, confirmation and unsubscribe from service requests. Offer voluntary signup. Avoid blocking navigation with an exit prompt.
- For chat, verify staffing, data handling and fallback contact. Make alerts dismissible. Test sharing and mobile quick actions with keyboard, touch and zoom without covering content.

### Privacy and accessibility

- Inventory data flows, recipients, retention, choices and contact routes. Obtain qualified review of applicable notices, terms and consent requirements in each jurisdiction. A generated page cannot certify compliance.
- Explain tested accessibility, known barriers and feedback channels in the accessibility statement. Check [applicable obligations](../07-quality-and-verification/wcag-2-2-2026.md#compliance-deadlines) for the specific operator.
- Include a working skip link, visible focus and unobscured controls. Test the focus order after dialogs and navigation. Provide keyboard and single-tap alternatives for drag controls such as image comparisons.
- Support user color preferences and an explicit theme choice. Respect reduced motion for anchors, return-to-top actions and decorative media. Keep the content readable when animation is disabled.

### Performance and measurement

- Load the main image promptly. Use responsive sources, reserve dimensions and defer offscreen media. Verify hints with a trace and avoid early third-party requests without approval.
- Test a print view of essential contact details, scannable QR links and the published URL. Check real 404 and 500 statuses with recovery links and a safe reference for reporting errors.
- Use server-side Sentry on Workers. Apply consent rules before activating PostHog or optional GA4 through GTM. Test refusal and withdrawal. In-memory storage alone cannot establish compliance.
- Measure intentional actions such as `sms_click` once. Keep form content, private identifiers and sensitive destinations out of analytics. Verify delivery separately from clicks.

### Editorial and localized content

- Publish original, reviewed news with source credits and dates. Include only public posts in RSS. Check item links and reading estimates. Use rights-cleared excerpts and genuine visitor questions.
- Publish distinct local pages only for verified coverage and useful local information. Cite comparison data and show its date. Offer contextual weather displays only with current data and a static fallback.
- Provide language-specific URLs, reciprocal alternatives and a visible language switcher. Treat browser language as a suggestion. Review translations, especially terms and service details.

### Booking and scheduling

- Preserve the confirmed booking system or use the approved shared scheduling integration. Check production licensing, calendars, time zones, capacity, staffing, support and ownership before committing to an embed.
- [Cal.diy](https://github.com/calcom/cal.diy) targets personal, non-production use. For a hosted provider, verify the actual plan and required team or routing features.
- Offer a direct booking link alongside a deferred embed. If staff must approve, label the action “Request an appointment” and show a pending state until confirmed.
- Test a valid slot, simultaneous requests for the last slot, unavailable dates, cancellations and provider outages. Block release for a promised booking action with no working destination.

## Category profiles

### Restaurant/Cafe

- Verify the menu, current prices, dietary claims, specials, holiday hours and chef profiles. Route allergy questions to trained staff. Use approved dish photography.
- Test reservation capacity, catering inquiries and ordering links. Describe a genuine `Restaurant` and its `Menu` where applicable.

### Salon/Spa

- Show service durations, prices, practitioner specialties, product information and applicable gift card or loyalty terms. Obtain release permission for each comparison photo.
- Verify appointment duration and practitioner availability together. Choose `BeautySalon` or the appropriate `HealthAndBeautyBusiness` subtype.

### Medical/Dental

- Verify credentials, accepted insurance, treatment information, telehealth coverage and approved urgent contact guidance. Provide a confirmed patient portal or approved intake channel.
- Keep sensitive details out of general forms and tracking. Determine applicable privacy notices and vendor obligations with the responsible organization. Verify appointment requests reach authorized staff.
- Select `MedicalClinic` or `Dentist` only for the actual practice. Distinguish individual professionals from locations.

### Legal

- Verify practice areas, jurisdictions, bar admissions, education and consultation terms. Date legal updates. Require local professional review of disclosures, past results and testimonials.
- Avoid guarantees and confidential case details. Keep intake separate from public analytics. Use `LegalService` for an eligible provider.

### Fitness/Gym

- Provide a mobile class schedule, filters, membership comparison, trial conditions and trainer credentials. Verify capacity, renewals and cancellation terms.
- Use approved tours and consented stories without promising outcomes. Use `ExerciseGym` for the actual facility.

### Automotive

- List supported vehicles, repair options, estimate ranges and offer expiration. Verify certification status and the actual towing or emergency channel before advertising it.
- Test scheduling with an unsupported model and a fully booked day. Use `AutoRepair` for an actual repair business.

### Construction/Contractor

- Verify licensing identifiers, insurance, bonding and service area. Publish a filterable portfolio, approved testimonials and a project timeline without exposing client addresses.
- State estimate costs and lead times. Check an out-of-area request. Match `HomeAndConstructionBusiness` to the trade where applicable.

### Photography

- Group licensed work by session or subject. Test full-bleed images, captions, lightbox focus return and protected client access. Require approval for featured shoots and social embeds.
- Explain package deliverables and rights at booking. Use a factual `Person`, `Organization` or qualifying local business identity.

### Real Estate

- Verify agent credentials, listing rights, attribution and update frequency. Reconcile map, list, virtual tour and expired listing states. Respect display agreements for MLS and IDX feeds.
- Keep neighborhood descriptions factual and review fair housing obligations. Label valuation requests and mortgage estimates with assumptions, dates and excluded costs. Use `RealEstateAgent` where accurate.

### Education

- Publish confirmed programs, faculty, accreditation scope, admissions dates, events, campus tours and accessible student resources. Verify the application path for the current term.
- Distinguish the `EducationalOrganization` from each real `Course`. Keep individual records in the approved portal.

### Financial/Accounting

- Verify service scope, credentials, fee terms, required disclosures and appointment availability. Date downloads and tax calendars by jurisdiction and period.
- Route financial documents through an approved client portal. Use `AccountingService` for the appropriate business.

### Retail

- Match store locations, inventory, product highlights and loyalty terms to the actual commerce system. Verify workshop registration, brand story and social shop destinations.
- Test out-of-stock and changed-price states at the connected checkout. Use `Store` for the location and accurate `Product` data on product pages.

### Non-Profit

#### Routes and participation

- Follow the [nonprofit inventory](page-set-expansion.md#nonprofit) for 14 standard and 10 specialist additions per language plus distinct retained routes. Confirm the homepage, mission, services, programs, impact, volunteering, contact and policies.
- Check financial reports, planned giving, ways to give, approved partners, press, consented stories, transcript archives, alumni, campaigns and resources. Substitute evidenced alternatives for irrelevant topics.
- Verify all campaign targets, dates, match conditions and reporting sources. Use `NGO` only when accurate. Distinguish an actual event from a fundraising target and a published article from a press link.

#### Giving journey

Use the [donation template](template-system.md#donationform-page-composition) and [Stripe integration](../06-build-and-slice-loop/stripe-first-donations.md) for both `/donate` and `/give`.

1. Link from the homepage and relevant programs. Verify the recipient and any published tax status, EIN and acknowledgement language before accepting funds.
2. Show up to four sourced impact tiers with currency, period and attribution. Selecting a tier changes only the amount. Never invent meal counts or benefits.
3. Use a single fiscal year and denominator for allocations. Check categories against the report, explain rounding and omit unsupported breakdowns.
4. Keep One-time accessible alongside Monthly when supported. Start extra gifts and recurring acknowledgement unchecked. Obtain explicit consent to the monthly total, timing and cancellation terms. Reset consent on quote changes.
5. Use the server quote and Stripe Checkout with Link where supported. Test pending, failed, cancelled and successful attempts in a sandbox. Reconcile payments on the server before confirming a gift.
6. Offer private tribute and recognition choices. Verify the donor FAQ against actual policies on receipts, refunds, privacy, recurrence, matching and alternative gifts. Check cancellation and receipt delivery.
7. Show only approved additional channels such as mail, in-kind gifts, donor-advised funds, stock, planned gifts and major-gift contacts. Keep tax and financial questions with the designated adviser.

#### Monthly goal example

Use verified public summaries only. Derive `apiConfigured` from the approved `VITE_PROJECTSITES_API` configuration. Require `liveGoalEnabled`, matching site, campaign, currency and reporting period, and a freshness limit chosen by the owner.

```js
export function campaignProgress(policy, data, nowMs) {
  if (policy?.liveGoalEnabled !== true || policy.apiConfigured !== true || !data) return null;
  for (const key of ['siteId', 'campaignId', 'currency', 'period']) {
    const value = policy[key];
    if (typeof value !== 'string' || !value.trim() || value !== data[key]) return null;
  }
  const { goalMinor, raisedMinor, asOfMs } = data;
  const { maxAgeMs } = policy;
  if (![goalMinor, raisedMinor, asOfMs, nowMs, maxAgeMs].every(Number.isSafeInteger)) return null;
  if (goalMinor <= 0 || raisedMinor < 0 || maxAgeMs <= 0 || asOfMs <= 0) return null;
  if (asOfMs > nowMs || nowMs - asOfMs > maxAgeMs) return null;
  return { goalMinor, raisedMinor, asOfMs, fraction: Math.min(1, raisedMinor / goalMinor) };
}
```

- Hide unavailable progress. When verified, show actual amounts, currency, period and timestamp alongside a labeled progress indicator. Cap the visual fill only.
- Check a genuine zero total, an exceeded goal, stale data, a disabled integration and an unexpected campaign. Keep the giving path usable if only the progress feed fails.

### Government/Institutional

- Provide a plain-language service finder, departmental contacts, accessible forms and documents, meeting agendas, notices and language choices.
- Determine applicable accessibility requirements for the operator and verify the complete service journey. Use `GovernmentOrganization` only for a government body.

### SaaS/Tech

- Compare real plans and billing periods. Verify trials, demos, integrations, sample code, API documentation, changelog and status links. Explain renewal terms before enrollment.
- Scope trust claims to current evidence. Test the conversion path and cancellation. Use `SoftwareApplication` for actual software and verify any published offers.

### Church/Religious

- Publish verified service times, visitor guidance, public leadership contacts, small groups, event details and accessible livestream or sermon archives.
- Make prayer requests private by default and limit recipients. Apply the same giving controls to `/give`. Distinguish a `Church` building from the community and individual events.

### Pet Services

- Verify grooming, training or boarding scope, staff credentials, prices, vaccination policies and referral contacts. Check pet eligibility before completing a reservation.
- Use approved gallery images. Reserve `PetStore` for an actual store and `AnimalShelter` for a shelter. Select a fitting service identity otherwise.

### Wedding/Events

- Compare packages, capacity, deposits, timelines and cancellation terms. Label vendor relationships. Verify photo permissions and availability before accepting an inquiry.
- Use `EventVenue` for a real venue. Keep private celebrations off public calendars. Publish an `Event` only when its public details are verified.
