---
name: "local-seo"
description: "Local SEO workflow for eligible business profiles, consistent citations, neutral review requests, verified trust claims and measured local outcomes."
updated: "2026-04-25"
---

# Local SEO pipeline

Help customers find a real business, understand its service area and complete a visit, call or booking. [Google describes local results](https://support.google.com/business/answer/7091?hl=en) in terms of relevance, distance and prominence. Track visibility by location and query. Never promise a position or assign invented weights to individual signals.

## Google Business Profile sync

Check [business eligibility and representation](https://support.google.com/business/answer/3038177?hl=en) and the owner’s authority before preparing a change. Compare each real location with its verified record. Keep conflicting facts pending until resolved.

### Fields to reconcile

- Use the real business name, location-specific phone, public URL and supported categories. Keep keywords and promotional claims out of the business name.
- Verify customer-facing address, service area, ordinary hours, holiday exceptions, services, description and applicable attributes. For a [service-area business](https://support.google.com/business/answer/9157481?hl=en) with no customer-facing premises, keep the private address hidden everywhere.
- Choose accurate, rights-cleared photos. Review the hero and up to five additional candidates. Confirm each image depicts the correct location and has permission for public use.

### Business Profile posts

Draft up to three useful [posts](https://support.google.com/business/answer/7342169?hl=en) for launch, covering an introduction, a service and a verified offer or event. Check eligibility, terms, local dates and landing pages. Omit nonexistent promotions. Publish only under the owner’s authorization.

### Profile output

Store a proposed field-level diff in `_gbp_sync.json` with location ID, source, verification time, before/after values, status and owner decision. Keep private records out of public assets. Use an authorized integration only where [API access](https://developers.google.com/my-business/content/basic-setup) and [policy](https://developers.google.com/my-business/content/policies) allow it. Otherwise generate manual instructions. Read back the published record before marking it verified.

Recheck the current profile immediately before writing. If another editor changed a proposed field, reconcile the difference first. A pending or rejected platform edit remains unverified.

### Name, address and phone consistency

Compare normalized business identity, address visibility and phone across header, footer, contact page, public markup, map link and profile. Flag a wrong location, private address disclosure or misdirected phone as a release blocker. Document legitimate localized formatting and approved tracking substitutions.

## Directory citations

Prioritize accurate, maintainable entries where customers actually search. The following are internal review windows. Directory acceptance and publication timing remain external.

### First day

Check existing Google Business Profile, Apple Business, Bing Places, Yelp, Facebook and applicable BBB listings. Verify the business is eligible for each channel, identify duplicates and recover existing owner-managed profiles before proposing new ones.

### First week

Evaluate relevant industry sources and current eligibility. These are research leads, with no assumption of an API, membership or endorsement.

| Sector | Candidate sources |
| --- | --- |
| Health and legal | Professional registers, Healthgrades, Zocdoc, state bar directories, Justia |
| Restaurants and salons | OpenTable, Tripadvisor, StyleSeat, Booksy |
| Real estate and construction | Local licensing registers, Zillow, Realtor.com, Houzz, Angi |
| Automotive and financial | Trade associations, repair networks, applicable professional registers |
| Fitness and education | ClassPass, local recreation directories, school registers, GreatSchools |
| Photography and pet services | WeddingWire, The Knot, local associations, Rover, BringFido |

### First two weeks

Check general and regional sources such as chambers, Yellow Pages, Manta and community directories where customers use them. Skip duplicate, irrelevant and low-quality listings. Avoid bulk placement for backlinks under [Google’s spam policies](https://developers.google.com/search/docs/essentials/spam-policies).

### Directory output

Maintain `_citations.json` and the corresponding D1 record by location and directory. Include URL, category, approved public contact fields, evidence, submission date, owner, next review and a state such as proposed, submitted, verified, rejected or retired.

### Automation

Use a supported write operation with the required approval and scope. A search or read API alone does not authorize editing. Check existing records before retries. For manual channels provide `_citation_instructions.md` with public values and a verification link. Never store access credentials in these artifacts.

## Review requests

Follow [Google Maps policy](https://support.google.com/contributionpolicy/answer/7400114?hl=en) and each destination’s solicitation rules. Invite genuine customers neutrally where permitted. Never offer rewards, seek only positive reviews, ask staff to pose as customers or pressure people to change feedback.

### QR flow

Use the verified location’s [Business Profile review link or QR code](https://support.google.com/business/answer/3474122?hl=en). Test the correct location on mobile and print. Keep an accessible plain link beside any QR image. Use `assets/review-qr.svg` only when generated from that approved destination.

### Review request page

On `/review` give every eligible customer the same visible choices, “Leave a Google review” and “Send private feedback.” Require no star rating, satisfaction screen, account signup or private form before the public link. Keep both choices available after any response.

### Post-visit workflow

Document the owner-approved audience, trigger, channel, opt-out handling and frequency cap in `_review_automation.md`. A 24-hour follow-up is a scheduling example. Apply a neutral eligibility rule to all completed visits.

- Use approved email delivery infrastructure and a truthful subject such as “How was your visit?” Respect suppression records.
- For SMS, verify channel-specific consent and [messaging policy](https://www.twilio.com/en-us/legal/messaging-policy) before sending. Possession of a phone number is insufficient.
- Provide a printable counter or receipt card with the same link. Respect platform-specific restrictions on soliciting reviews.
- Test positive, neutral and negative feedback paths for identical public access. Suppress duplicates by visit and channel. Do not send messages during fixture checks.

### Review widget

- Follow [Places API display and attribution rules](https://developers.google.com/maps/documentation/places/web-service/policies) when presenting licensed reviews. Check current attribution, storage, author links, review text and refresh obligations. Link to the source when display permission is unclear.
- Use the actual available count and a keyboard-accessible layout. Aim for three useful reviews where available. Clearly label directly supplied testimonials and verify consent and source. Never fabricate missing entries or imply a selection is the complete record.
- Keep public review requests independent of sentiment and the displayed sample. Apply relevant [FTC review guidance](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers) for US campaigns.

## Trust claims and badges

### Check the issuer

- Verify claimed BBB ratings, chamber membership, professional licenses, insurance, ASE, trade associations and marketplace status with the actual issuer. Confirm the legal entity, location, scope, status, expiration, verification URL and mark-use rights.
- Check current Local Services Ads program terms before describing a designation. A paid listing alone cannot establish accreditation.
- Do not infer HIPAA, GDPR, SOC 2 or accessibility compliance from a declaration or automated check. Route claims through the responsible reviewer and preserve scope and dates. [W3C explains the limits of automated evaluation](https://www.w3.org/WAI/test-evaluate/tools/selecting/).

### Badge assets

Use only approved issuer artwork under its usage terms. When no authorized asset exists, use accurate plain text and a verification link if permitted. Never generate substitute certification seals or copy unlicensed marks.

### Placement

Show a relevant claim near its service or in the trust section. Include accessible text and an evidence link. Remove expired, revoked or unsupported claims and recheck the rendered pages.

## Local conversion tracking

### PostHog and GA4 events

Follow the site’s telemetry tier and consent policy. Define event ownership before configuring tags. Keep [personal information out of Analytics](https://support.google.com/analytics/answer/6366371?hl=en), including form text, email addresses, phone numbers and identifying URL parameters.

| Event | What it records |
| --- | --- |
| `phone_click`, `email_click` | A telephone or mail link was activated. |
| `direction_click`, `booking_click` | Directions or booking navigation began. |
| `form_submit` | A form submission was attempted. Check for an existing enhanced measurement event. |
| `generate_lead`, `booking_confirmed` | The server accepted a lead or the booking provider confirmed a reservation. Deduplicate retries. |
| `chat_open`, `review_click`, `social_click` | A visitor opened a widget or followed a destination link. |
| `menu_download`, `coupon_claim` | A menu download was requested or a coupon was actually issued. Track a coupon click separately. |

### GA4 key events

Use the [recommended event definitions](https://developers.google.com/analytics/devguides/collection/ga4/reference/events) where applicable. Configure collection once through the approved integration. Mark selected [key events](https://support.google.com/analytics/answer/13128484?hl=en) in GA4 separately. Check tag and server delivery for duplicates. Label click-only goals as proxies in reports.

### Call tracking

Check eligible [Google Ads call reporting](https://support.google.com/google-ads/answer/6095882?hl=en) or an approved provider such as CallRail. Verify countries, costs, destination, forwarding behavior and fallback. Keep the owner’s public number available. Record a completed call only from validated call evidence. Leave recording off without appropriate authority, notices and controls.

### Local funnel

Define a [PostHog funnel](https://posthog.com/docs/product-analytics/funnels) for visits, engagement, contact attempts and verified outcomes. Keep directions and other offline proxies separate. Compare equivalent periods and traffic sources. A weekly drop over 20% is an internal alert threshold. Require a meaningful baseline and inspect consent, seasonality and instrumentation before diagnosing performance.

## Local structured data

- Choose an accurate [LocalBusiness](https://developers.google.com/search/docs/appearance/structured-data/local-business) subtype for real public premises. Check Google’s required fields for eligibility. If an address must remain private, omit it and use another accurate entity type where appropriate. Never manufacture premises.
- Include only visible, accurate and reusable [properties](https://schema.org/LocalBusiness). Check public coordinates, service areas, price range, menu, regular and special hours, accepted payment methods, currencies, verified profiles and specialties against the location’s own records.
- Do not republish ratings collected from Google Places or other sites as aggregateRating. [Google’s review rules](https://developers.google.com/search/docs/appearance/structured-data/review-snippet) exclude self-serving local business review snippets, including embedded third-party widgets controlled by the reviewed business.

## Integration points

- [Research](research-pipeline.md) supplies verified business facts and permissions. [Media](media-acquisition.md) handles approved imagery. [Build prompts](build-prompts.md) consume the verified records.
- [Quality gates](quality-gates.md) check location identity, public address handling, neutral review access and accurate structured data. Exercise these checks against both storefront and service-area fixtures.
- Map [domain actions](domain-features.md) to the [observability skill](../13-observability-and-growth/SKILL.md). Verify one event per action after consent, no false booking on a click and no duplicate count after a retry.
