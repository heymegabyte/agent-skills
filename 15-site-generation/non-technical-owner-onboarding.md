---
name: "non-technical-owner-onboarding"
description: "Design a three-screen ProjectSites.dev intake, private draft, owner approval and verified updates by email or admin."
updated: "2026-12-14"
---

# Non-technical owner onboarding

Design for a business owner using a phone. The first outcome is a private draft. Publish only after the owner reviews it. These routes describe a proposed journey, with availability and timing to verify in the product.

## Three screens

Give each step a title, progress count, Back button and saved answers. Use visible labels, an error summary linked to fields and announced status changes.

### 1. Find your business at `/start`

- Ask for a business name or website. Offer manual entry from the start. Keep a website as an owner hint.
- On explicit search by name, use [Text Search (New)](https://developers.google.com/maps/documentation/places/web-service/text-search) with a city if needed. Send `textQuery` and request `places.id,places.displayName,places.formattedAddress` via `X-Goog-FieldMask`.
- Show candidates with [required attribution](https://developers.google.com/maps/documentation/places/web-service/policies) and “None of these”. If the lookup fails, keep the typed name and ask for location or service area.
- Retain a selected place ID for lookup. Collect publishable facts, reviews and photos independently with permission. A directory match establishes neither ownership nor reproduction rights.

### 2. Pick a starting style at `/start/style`

- Offer Classic (warm, serif), Bold (dark, strong type) and Minimal (spacious, quiet) as labelled radio choices with mobile previews.
- Use approved material or clearly marked sample content. Confirm any palette sampled from a logo, check contrast and respect reduced motion.

### 3. Send my draft at `/start/finish`

- Review the name, style, email, costs and data use. Let the owner correct mistakes before choosing “Email my draft”.
- Confirm mailbox access, start one build per intake ID and show “Draft in progress”. Offer a visible status page and a resend action.
- Send a private review link when ready. Establish authority to represent the business separately, using an existing verified owner or operator review before allowing publication.

## Four controls in the owner area

Use the configured sign-in flow at `/admin`, such as a [Better Auth magic link](https://www.better-auth.com/docs/plugins/magic-link). Check current site membership on every change. Opening a link only shows the review.

1. **Business details.** Edit hours, biography and services. Preview visible text and matching [local business data](https://developers.google.com/search/docs/appearance/structured-data/local-business). Keep Google Business Profile changes separate.
2. **Photos.** Keep originals in private R2 storage. Verify permission, relevance and alt text before publishing approved derivatives. Ask for a replacement when uncertain.
3. **Bookings and payments.** Test calendar availability separately. Let Stripe collect required details through [Connect onboarding](https://docs.stripe.com/connect/embedded-onboarding). Check required capabilities, `charges_enabled` and `payouts_enabled` for the chosen flow before promising each function.
4. **Help.** Offer configured support contacts, status, the last verified release and a way to correct or withdraw content. Provide an accessible alternative to email.

## Reply by email

- Configure Amazon SES receiving in a supported region with a receipt rule and private storage. Use an opaque reply address mapped to a site. Keep provider configuration on the server.
- Deduplicate deliveries by site and received message ID. Treat the sender, body and attachments as suggestions. Route uncertain senders to support. Show the proposed change only in the authorized owner area.
- “Sunday 11–7” needs confirmation of morning, evening, local time and recurring versus holiday hours. Show “Closed → Sundays 11 am to 7 pm” for the selected location, then update visible hours and structured data together.
- For a headline, check evidence for claims. For a blog post, team photo or catering page, verify rights and review the exact copy, media and destination.
- Route pricing, domain, processor, legal or redesign requests to the relevant specialist. Obtain explicit approval for costs or external changes. A reply alone never publishes or changes a listing.

## Verify each revision

This SQLite example models one owner and one release at a time. Provision the site after checking authority. Zero means no revision yet. Use immutable site-scoped snapshots for the actual content.

```sql
CREATE TABLE sites (
  site TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  draft INTEGER NOT NULL DEFAULT 0,
  pending INTEGER,
  live INTEGER NOT NULL DEFAULT 0,
  CHECK (live >= 0 AND draft >= live),
  CHECK (pending IS NULL OR (pending = draft AND pending > live))
) STRICT;
```

Bind values in order. Save the new snapshot and its intake receipt atomically with this update for the authorized site and expected base revision. Reconcile a zero-row result before accepting another edit.

```sql
UPDATE sites SET draft = draft + 1
WHERE site = ? AND draft = ? AND pending IS NULL;
```

After validation and an explicit “Publish this version” action, bind site, verified owner ID and reviewed revision. A worker can recover pending releases by polling. Serialize deployment per site and deduplicate by site and revision.

```sql
UPDATE sites SET pending = draft
WHERE site = ? AND owner = ? AND draft = ? AND draft > live AND pending IS NULL;
```

Read the release ID and changed content from the public URL. Only after both match, bind the site and observed revision. Notify the owner once on a successful transition through a durable outbox.

```sql
UPDATE sites SET live = pending, pending = NULL
WHERE site = ? AND pending = ?;
```

## Costs, discovery and recovery

- Show current plan limits, trial end, renewal, cancellation and what remains available on expiry. Confirm paid changes in Checkout and reconcile payments from provider events. Treat a redirect as a return to the site.
- Offer an available platform address. Quote registration and renewal separately. For custom domains, check the hostname, certificate and DNS before switching. Keep the working address available.
- Link useful industry or city pages to the same intake with editable suggestions. Avoid duplicate doorway pages. Keep referral links separate from private review links.
- Use server-side product integrations only with entitlement and budget. Default optional tracking off pending applicable consent. Review privacy, terms and accessibility information before publication.
- Retry temporary failures within a limit. When the outcome is unknown, show “Checking your update”, inspect production and retain the pending record. Escalate with the revision ID and a support contact.
- After confirmed failure, stop outstanding workers and verify rollback before clearing the matching pending revision under the site lock. Keep the draft for correction. For bounced mail, offer address correction and renewed verification.

## Acceptance journey

Have a first-time owner start from the homepage on a phone, reject a wrong match, finish manually, correct an email address, approve a draft and verify the live URL. Repeat with keyboard and screen reader users.

Ask for a Sunday change by reply. Verify the old hours persist before approval, the new hours appear after readback and duplicate mail creates no extra release. Exercise an unavailable lookup, stale approval, failed build and incomplete payment setup. Record where help was needed and retest after fixes. Automated checks alone cannot establish WCAG conformance.
