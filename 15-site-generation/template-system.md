---
name: "template-system"
description: "Select and verify a shared React 19 site starter, map research to routes, compose local and nonprofit features, then check the rendered release."
updated: "2026-12-14"
---

# Template System

Choose the starter by category below. Verify the pinned revision, manifest, lockfile and exports before copying the prepared image into an empty `~/build/`. Preserve the source template. Record the actual paths in the build plan. This is a target layout, not proof of installed files.

## Template Structure

```
template/
├── index.html          — entry point, meta tags, GTM snippet placeholder
├── package.json        — declared React, TanStack Router, Tailwind and shared UI dependencies
├── vite.config.ts      — build config, path aliases (@/ → src/)
├── tsconfig.json       — strict mode, path aliases
├── bun.lock            — frozen dependencies for a Bun-based image
├── src/
│   ├── main.tsx        — router setup, scroll restoration
│   ├── App.tsx         — layout shell (header+outlet+footer), route definitions
│   ├── components/
│   │   ├── ui/         — product composition using @theme.tools/ui exports
│   │   ├── Header.tsx  — responsive nav, mobile sheet menu, logo slot
│   │   ├── Footer.tsx  — columns layout, social links, copyright, legal links
│   │   ├── Hero.tsx    — full-width, parallax-ready, gradient overlay, CTA slots
│   │   ├── Section.tsx — reusable section wrapper with IntersectionObserver animations
│   │   ├── ContactForm.tsx — Turnstile-ready, Zod validation, submission handler
│   │   ├── local/      — local business compositions for the selected category
│   │   ├── BlogList.tsx    — paginated blog listing with category filters
│   │   ├── BlogPost.tsx    — full post with TOC, sharing, related posts
│   │   └── DonationForm.tsx — one-time/monthly toggle, Stripe integration
│   ├── hooks/
│   │   ├── useInView.ts    — IntersectionObserver hook
│   │   ├── useSEO.ts       — meta tag management
│   │   └── useServiceWorker.ts — SW registration + offline detection
│   ├── pages/          — route pages (Home, About, Services, Gallery, Contact, FAQ, Blog)
│   ├── theme.css       — Tailwind v4 theme tokens and dark mode
│   ├── lib/            — utils.ts (cn helper), constants.ts (brand tokens)
│   └── styles/
│       └── globals.css — @layer reset/base/components/utilities, custom properties, animations
├── public/
│   ├── robots.txt      — template (SITE_URL placeholder)
│   ├── sitemap.xml     — template (SITE_URL placeholder)
│   ├── feed.xml        — Atom feed for published posts
│   └── _redirects      — Cloudflare static asset redirects
├── inspect.js          — post-build checker (validates build output, checks for placeholders)
└── validate-urls.js    — compares original sitemap URLs against new routes + _redirects, exits 1 if any 404
```

## Customization Points

### Brand tokens (`src/theme.css`)

- Read the top-level `primary` and `secondary` hex colors and `color_source` checked by `validate-brand-colors.mjs`. Normalize legacy nested values before validation.
- Expose `--color-primary` and `--color-secondary` via `@theme`. Choose accessible accent, foreground and background pairs from approved brand tokens. Verify them on actual surfaces.

### Font

- Map `_brand.json.fonts.heading` and `fonts.body` to `--font-heading` and `--font-body` with available font files and fallback families.

### Content slots

Fill site name, headline, call to action, phone, email, address and hours from verified public fields. Omit unavailable optional slots. Keep research files outside `public/`.

### Page generation

- Compare `_scraped_content.json` against the [page set](page-set-expansion.md). Keep retained routes and the required standard, additional and translated pages.
- Run `validate-page-set-completeness.mjs` with its [route inventory inputs](quality-gates.md#route-inventory). Verify specific paths, status and content independently.
- Blog posts get individual dynamic routes (`/blog/$slug`).
- Use [static asset redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) for asset requests. Handle Worker-served redirects in the Worker and test the response status and destination.
- Register each route in the TanStack Router route tree.

## Animation presets

- **`fade-up`** — translateY(20px)→0, opacity 0→1, 600ms ease-out, IntersectionObserver triggered
- **`fade-in`** — opacity only, 400ms
- **`slide-left/slide-right`** — translateX(±40px)→0, 800ms
- **`scale-in`** — scale(0.95)→1, 500ms
- **`stagger-children`** — each child delays 100ms

All presets respect `prefers-reduced-motion`. Scroll-driven hero parallax via `animation-timeline: scroll()` with `@supports` gate.

### Reveal content after observation

- Render content visible during server rendering. If JS, hydration or observer setup fails, leave it visible.
- Observe only opted-in `[data-reveal]` nodes outside the initial viewport. On intersection add `reveal-visible` once, unobserve and disconnect on unmount.
- Exclude hero content, focused elements and `.no-reveal` areas. Apply this pattern in `src/styles/globals.css` and test with motion disabled.

```css
@media (prefers-reduced-motion: no-preference) {
  [data-reveal="fade-up"].reveal-visible:not(:focus-within) {
    animation: fade-up 600ms ease-out;
  }
  @keyframes fade-up {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: none; }
  }
}
```

## inspect.js (Post-Build Validator)

Run the starter's inspection command after the production build. If its scripts differ, record the equivalent checks and results.

1. Verify the configured output directory and every prerendered entry.
2. Reject unresolved slots, draft text and placeholder URLs in published content.
3. Resolve local assets relative to each document and the deployment base. Check generated and public files, CSS URLs and responsive candidates.
4. Inspect browser errors and unexpected warnings on direct loads and navigation.
5. Measure unique initial JavaScript and CSS per route under the house limit of 500 KB gzip. Report lazy chunks separately.

Return a nonzero exit status with the failing path and check. Rebuild and rerun after fixes.

## Shared UI components

Inspect the installed `@theme.tools/ui` exports before composing buttons, cards, badges, dialogs, mobile menus and carousels. Use [Tailwind v4 theme variables](https://tailwindcss.com/docs/theme) to connect each brand slot to approved tokens. For legacy templates follow the [component migration guide](../rules/shadcn-design-system.md).

## Local Business Component Patterns (***CRITICAL***)

These names describe intended compositions under `src/components/local/`. Check availability in the selected starter and use the shared UI exports.

### HeroWithPhoto.tsx

- Use a rights-cleared photo of the business. Check the actual crop and contrast behind the name and verified tagline at each breakpoint.
- Include Call and Directions only for verified numbers and visitor destinations. Stack controls on narrow screens.

### ServiceCards.tsx

- Render real services with relevant images, descriptions and published prices where available. Match hover cues on keyboard focus.
- Use a responsive grid or a labelled carousel with buttons and accessible content at high zoom.

### TestimonialCarousel.tsx

- Show authorized reviews with required provider and author attribution. Follow [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) for retrieval, display and storage. Omit unverified counts.
- Start paused. Offer labelled previous and next buttons alongside swipe. If rotation is offered, provide a stop control, stop on focus and hover, and require explicit restart.
- Render a single review statically. When none can be displayed, offer the neutral review action if eligible.

### MapEmbed.tsx

- Use a titled, lazy [Maps Embed](https://developers.google.com/maps/documentation/embed/embedding-map) iframe for a public location. Choose place mode with an encoded `q` or view mode with center and zoom.
- Provide a directions link, hours in the site's local time and verified transit information outside the frame. Use a themed illustration for custom colors.

### StickyPhoneCTA.tsx

- Mobile-only (`@media (max-width: 768px)`), fixed bottom bar, brand-primary bg, `z-index:50`.
- Reserve space including the safe area. Verify focused controls and footer links stay visible, including at high zoom.
- Min 44px touch target.

### NAPFooter.tsx

- Match verified public contact information in the footer and JSON-LD. Omit private addresses for service-area businesses. Label links and expose hours on mobile.

### TrustBadges.tsx

- Show badges and claims only with current authorization, visible evidence and relevant dates. Link the issuer where possible. Give informative badges text alternatives.

### ReviewCTA.tsx

- Offer all eligible customers the same review and private feedback choices regardless of sentiment. Follow the [neutral review flow](local-seo.md) on contact and thank-you pages.
- Check the QR code and direct link reach the same verified destination. Never require a rating or offer incentives.

### GalleryGrid.tsx

- Show approved gallery images with accurate captions and text alternatives. Provide labelled buttons to open a lightbox and lazy-load offscreen images.

### BeforeAfterSlider.tsx

- Pair the draggable comparison with labelled keyboard controls and tap buttons to adjust or show either image. Supply labels and descriptions for both views. Disable transitions for reduced motion.

### QuickActions.tsx

- Show only working actions for the business. Label each action, give it a 48px target and collect consented events only for actual activations.

### EmergencyBanner.tsx

- Evaluate overnight intervals, holidays and daylight saving transitions in the business's verified IANA time zone using `Intl.DateTimeFormat` with `timeZone`.
- Show an after-hours number only with confirmed hours and an authorized service. If the schedule is uncertain, show ordinary contact information.

### SpeedDial.tsx

- Use a labelled disclosure button with `aria-expanded` and ordinary links. Keep collapsed actions outside tab order. Avoid overlap with the phone bar.

### LocalSchemaGenerator.tsx

- Use shared schema helpers for visible LocalBusiness, breadcrumb and eligible FAQ details. Keep addresses structured and omit self-serving rating markup. Check `validate-jsonld-schema.mjs` against the output.

### BookingEmbed.tsx

- Use an approved provider with a titled responsive frame and a direct booking link, or a labelled form with explicit validation and error recovery.
- Distinguish a booking request from a provider-confirmed appointment. Track only observable consented actions.

### DonationForm.tsx

- Compose the shared React controls for `/donate` and `/give` using the [Stripe-first donation contract](../06-build-and-slice-loop/stripe-first-donations.md).
- Offer suggested amounts, Custom, monthly and one-time choices, optional tribute and anonymity. Confirm the full total and cadence before continuing to Stripe-hosted Checkout.
- Resolve currencies, limits, supported choices and recipient on the server. Use the single `DonationFormProps` definition below. Keep secondary links under “Other ways to give.”

### BlogList.tsx

- Paginated grid (2-col desktop, 1-col mobile); props: `posts[]` (title, slug, excerpt, date, image, author, readingTime).
- Category filters when helpful. Label the Atom subscription link in the header.

### BlogPost.tsx

- Props: `title, content, date, author, image, readingTime, relatedPosts[]`.
- TOC sidebar for posts >1500 words; Web Share API with fallback; related posts grid.
- JSON-LD BlogPosting schema; `<link rel="canonical">`; previous/next nav.

### RSSFeed

- Generate `public/feed.xml` before build using [Atom 1.0](https://www.rfc-editor.org/rfc/rfc4287.html) with the `http://www.w3.org/2005/Atom` namespace, stable IDs, titles, update times, author information and canonical entry links.
- Emit `<link rel="alternate" type="application/atom+xml" href="/feed.xml">` for a root deployment. Resolve it against the site base and check the served feed with an XML parser.

## Citation Components (***skill 15 + rules/citations.md***)

### Citation.tsx

- Link visible author and year to a unique reference ID from `_citations.json`. Include the matching reference list and a source for each material metric.
- Verify keyboard navigation, reduced motion and the reference graph with `validate-citations.mjs`.

## Universal Helper Components

Use the starter's shared components for the following behaviors. Check actual exports before importing.

### MailLink.tsx

Use a verified public mailbox. Encode reserved characters in each part per [RFC 6068](https://www.rfc-editor.org/rfc/rfc6068.html) and retain the readable address. Omit unrequested headers.

### TelLink.tsx

Normalize a verified number with its known region before rendering. Preserve its formatted display. This last check accepts only canonical international digits with a leading plus. It cannot verify ownership, reachability or SMS support. Use plain text for unresolved numbers.

```js
export function contactHref(number, scheme = 'tel', supportsSms = false) {
  if (typeof number !== 'string' || !/^\+[1-9]\d{1,14}$/.test(number)) return null;
  if (scheme === 'tel' || (scheme === 'sms' && supportsSms === true)) {
    return scheme + ':' + number;
  }
  return null;
}
```

### AddressBlock.tsx

- Bordered card with map-pin SVG; three size variants.
- Props: `lines: string[]; label?: string; mapsQuery?: string; mapsMode?: 'dir'|'search'; size?: 'sm'|'md'|'lg'`
- `mapsMode='dir'` → `https://www.google.com/maps/dir/?api=1&destination=<urlencoded>` (default for street addresses)
- `mapsMode='search'` → `https://www.google.com/maps/search/?api=1&query=<urlencoded>` (PO Boxes / no-direction-target)
- Whole tile is click target (per always.md "tile-as-link" rule); `target="_blank" rel="noopener"`.

### Lightbox.tsx

- Use the shared dialog and gallery controls. Portal to a viewport-level root and let one layer own scroll locking and scrollbar compensation.
- Preserve horizontal and vertical scroll at open. On close restore the opener's focus without scrolling and restore the captured position if the route is unchanged. Clean up on unmount.
- Verify Tab containment, Escape, accessible names, zoom and focus restoration with long pages, nested scroll containers and reduced motion.
- Group approved large images by `data-gallery` and mark openers with `data-zoomable`. Exclude logos and decorative images.

### FullWidthMap.tsx (route-conditional, per skill 15 §Quality Bar(2))

- Use only on public location routes with a verified address or visitor destination.
- Use a full-width wrapper and a responsive titled iframe with lazy loading. Preserve a usable address when embedding fails.
- Below map: `<AddressBlock size="lg">` + "Get Directions →" deep link + hours grid.
- NEVER use on home/about/services — those use `<MapEmbed>` with `max-w-*` or `<StylizedMap>`.

### StylizedMap.tsx (route-conditional alternate)

- Hand-drawn SVG neighborhood/region with brand-color paths, business pin, decorative streets — no iframe.
- Provide a text equivalent for meaningful maps and measure loading cost on the target devices.

### PageHead.tsx and page-meta.ts

- Follow the [route metadata contract](../09-brand-and-content-system/per-route-metadata.md). Resolve each route's title, description, canonical URL, social preview, app metadata and structured data from its published record.
- Use TanStack Router's `head` and `HeadContent` for [document head management](https://tanstack.com/router/latest/docs/framework/react/guide/document-head-management). Emit metadata in the first HTML response and verify it updates on client navigation.
- Fail the build on a missing entry for a known page. Serve unknown paths with HTTP 404 and distinct metadata. Never substitute the homepage canonical.
- Run `validate-route-metadata.mjs` on the build directory and compare rendered tags after navigating between routes.

### CountUp.tsx

- Render the final accessible value immediately. Animate a decorative copy only when motion is enabled. Cancel pending animation frames on cleanup.
- Suffix (`+`/`%`/`x`) renders OUTSIDE animated digit node (NEVER inside — `5,000+` ticking through `1,234+` looks broken).
- Link the reported value to its source.

### renderInline.tsx

- Parse inline links with a CommonMark-compatible parser. Keep raw HTML disabled. Preserve ordinary text and reject unsupported destinations.
- Resolve relative paths against the page URL. Use the router for internal navigation and dedicated helpers for telephone and email links.
- Test parentheses, escaped characters, multilingual labels, fragments and malformed links.

### Universal underline-hover sweep

Use a persistent, single text underline for prose links in `src/styles/globals.css`. Keep an independent focus outline, including in forced colors. Allow icon buttons and image links to use component-specific cues.

```css
main :where(p, li) a:not([data-no-underline]), .underline-hover {
  text-decoration: underline currentColor;
  text-underline-offset: 0.18em;
}
main a:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}
[id] { scroll-margin-top: var(--header-offset, 5.5rem); }
```

## Three-Site Review Templates

***2026-05-02 cycle — lonemountainglobal/njsk/nyfoldingbox 13-critique generalization***

Apply these patterns to the selected starter and verify their behavior in a production build.

### BrandLogo.tsx (transparent-variant `<picture>` swap)

- Select `transparent_light_url` on dark backgrounds and `transparent_dark_url` on light backgrounds. Use `original_url` only if readable.
- Use `<picture>` with `prefers-color-scheme` only where the surface follows that preference. Check fixed header and footer surfaces independently.

Prefer approved variants. For a removable SVG background, edit a copy and verify the mark survives rasterization. Inspect alpha values in expected transparent regions and compare both variants on light and dark surfaces. Preserve intentional backgrounds. Never strip the alpha channel to create transparency.

`_brand.json.logo` schema:

```ts
interface BrandLogo {
  original_url: string;             // full horizontal/wordmark
  original_icon_url: string;        // square icon-only
  transparent_dark_url: string;     // dark-text variant for light bgs (header on cream/white)
  transparent_light_url: string;    // light-text variant for dark bgs (footer on navy)
  font_family: string;              // extracted via vision, used for nav/H1
  dominant_luminance: number;       // 0-1, drives theme polarity
}
```

### XIcon.tsx

Verify the official X artwork in the shared icon set. Name the social link by its destination and hide redundant decorative icons from assistive technology.

### FullBleedSection.tsx

Place the section at the full-width layout level, outside any constrained column. Apply the background there. Limit only the inner content with `mx-auto max-w-7xl px-6`. Verify both edges against the document's client width and check for horizontal scrolling at each breakpoint.

### ExpandableCard.tsx

- Compose the shared disclosure with a labelled button and `aria-expanded`. Hide collapsed content from keyboard navigation.
- Ensure the expanded panel can show menus without clipping. Handle zero duration, interrupted motion and rapid toggles without relying on `transitionend` alone.
- Test pointer and keyboard expansion, reduced motion, focus order and child popovers at narrow widths.

### R2AssetRewriter

- Build an inventory of authorized assets before Vite runs. Save verified files by content hash and real media type. Map each source URL to its published location.
- Resolve HTML, responsive candidates, CSS and application data through that map before bundling. Keep editorial citations and external links intact.
- For R2, verify uploaded object keys, types and served URLs. For bundled assets, check Vite's emitted paths. Fail on missing files or unapproved external embeds.

### Stripe-first DonationForm

1. Load public campaign settings for the current site. If the recipient or payment capabilities are unavailable, display the status and disable submission. Keep account identifiers and product selection on the server.
2. Use approved minor-unit presets from [payment policy](../rules/payments.md), filtered by campaign, currency and cadence. Render only supported impact tiers and validate custom entries against the same limits.
3. Request a server quote. Show the complete total including any optional extra contribution. Start the extra unchecked. Show Monthly first when supported, keep One-time visible and require affirmative consent to the exact recurring terms.
4. Submit the accepted quote and attempt ID to `POST /api/donate/checkout`. The Worker creates a hosted Checkout Session in `payment` or `subscription` mode with Link enabled where eligible. Existing site-specific routes may delegate to that handler.
5. Redirect to the returned URL. Show pending status until the server reconciles a paid Session or subscription invoice. Refer to the [Stripe integration guide](../06-build-and-slice-loop/stripe-first-donations.md) for retries, account scope, webhooks and acknowledgement.

### DonationForm props

This is the template’s public display contract. Validate public configuration during ingestion and independently validate every amount and account association in the Worker. Migrate legacy major-unit fields using the configured currency precision before rendering.

```ts
interface DonationFormProps {
  siteId: string;
  campaignId: string;
  orgName: string;
  currency: string;
  suggestedAmountsMinor: readonly number[];
  monthlyEnabled: boolean;
  extraMinor?: number;
  impactTiers: ReadonlyArray<{ amountMinor: number; outcome: string; refId: string }>;
  allocations: ReadonlyArray<{ label: string; pct: number; refId: string }>;
  ein?: string;
  externalDonationUrl?: string;
  mailingAddress?: readonly string[];
  majorGiftsEmail?: string;
  liveGoalEnabled?: boolean;
}
```

## DonationForm page composition

Use the same form and consent behavior for nonprofit `/donate` and church `/give` routes. Keep the primary action reachable from the homepage and relevant program pages.

1. **Hero** — Give one sourced mission statement and a link to the form. Verify the receiving organization’s identity before showing legal status, EIN or tax language.
2. **Impact tiers** — Select up to four documented outcomes from `_research.json.donations.impact_tiers`. Include a cited amount, currency and period. A card may prefill a supported amount. It must never submit or change frequency.
3. **Where your money goes** — Use `_research.json.donations.allocations` from a verified report with one fiscal year and denominator. Explain rounding. Omit unsupported figures, incomplete breakdowns and invented percentages.
4. **Donation form** — Include tribute and donor-wall privacy choices. Update the primary button with the quoted amount and cadence. With analytics consent, track `donation_click`, `donation_amount` and `donation_recurrence` using nonidentifying categories. Keep personal details and payment confirmation out of client analytics.
5. **Monthly goal** — Require `liveGoalEnabled`, a configured `VITE_PROJECTSITES_API`, a positive goal and verified totals in the same currency and period. Show the reporting time. Omit the widget when data is unavailable.
6. **Donor FAQ** — Review all topics below and publish only verified, relevant answers. Use the approved inline renderer, keep answers under 120 words and match any [FAQPage markup](https://developers.google.com/search/docs/appearance/structured-data/faqpage) to visible content and eligibility.
7. **Other ways to give** — Place approved alternatives in `<section data-donate-section="other-ways">` below Stripe. Retain supported mail-in, planned giving, employer match, donor-advised fund, in-kind and major-gift contact paths.

Donor FAQ coverage includes tax status, one-time versus recurring gifts, changing or cancelling a subscription, tribute gifts, stock, crypto, donor-advised funds, corporate matching, IRA qualified charitable distributions, bequests, acknowledgement timing, receipt sender, donor privacy, refunds, volunteer-hour matching and large gifts. Refer uncertain financial or tax questions to the organization’s approved contact.

Test the release checks in [build-breaking rules](build-breaking-rules.md) against rendered behavior. Preserve pending, cancelled, failed and confirmed states across navigation.

## Jewel + Locale Components

Use the [page set](page-set-expansion.md) and [locale checks](quality-gates.md#locale-mirrors) to inventory required features. Verify the selected starter's actual exports and rendered content before counting any feature complete.

### FinancialBreakdown.tsx

- Match expense categories and fiscal period to the cited filing. Show actual figures in an accessible table alongside any animated chart. Avoid double counting infrastructure within program or administration totals.
- Link the verified report with date and file size. Show external ratings only with current attribution and permission.
- **Props**: `allocations:Array<{label:string;pct:number;refId:string}>; form990Url:string; form990Year:number; charityNavigatorRating?:1|2|3|4; ein:string`

### PlannedGivingGrid.tsx

- Show only documented giving paths. Require organization-approved wording for bequests or tax information. Direct individual questions to a qualified adviser.
- Planned-giving-officer contact card (`<MailLink>` + `<TelLink>` + headshot + bio).
- **Props**: `ein:string; orgName:string; officer:{name:string;email:string;phone:string;photo:string;bio:string}`

### WaysToGiveTaxonomy.tsx

- Link only supported giving paths from `enabledPaths` and verify each final destination. Never advertise a method the organization cannot accept.
- Groups by giving-vehicle-class (cash/securities/legacy/non-cash/match); mobile: horizontal scroll.
- **Props**: `enabledPaths:Array<{slug:string;label:string;benefit:string;icon:LucideIcon}>`

### PartnerLogoWall.tsx

- Grayscale→color-on-hover logo grid grouped by partner-type (foundations | corporate | government | community | media).
- Show the relationship and outbound link on keyboard focus and touch as well as hover. Verify logo permission and date. Exclude logos from the lightbox.
- **Props**: `partners:Array<{type:string;name:string;logo:string;url:string;relationship:string;since:number}>`

### PressMentions.tsx

- Link each outlet, headline, date and original paraphrase to its source. Provide outlet filters. Reserve article markup for actual article pages.
- **Props**: `mentions:Array<{outlet:string;outletLogo:string;headline:string;date:string;paraphrase:string;url:string}>`

### TestimonialCarousel.tsx (extended)

Existing Google-reviews spec PLUS consent-tagged guest/volunteer/donor stories:

- Filter by the approved story category. Confirm active consent for each public field before generating client data. Exclude withdrawn stories and keep consent records private.
- Use the same accessible carousel controls as the local version. Show outcome statistics only with citations.
- **Props**: `stories:Array<{source:string;name:string;photo?:string;role:string;quote:string;outcome?:{stat:string;refId:string}}>`

### TranscriptPlayer.tsx

- Paired audio/video + transcript blocks `{timestamp; speaker; text}` as scrollable side panel with click-to-seek.
- Offer synchronized captions for video and descriptions of significant visual information. Label chapter buttons and speakers with text. Provide transcript search and VTT and SRT downloads.
- **Props**: `mediaUrl:string; mediaType:'audio'|'video'; chapters:Array<{title:string;start:string}>; transcript:Array<{timestamp:string;speaker:string;text:string}>; vttUrl:string; srtUrl:string`

### AlumniGrid.tsx

- Publish only consented details. Support program and decade filtering when verified data exists.
- **Props**: `alumni:Array<{name:string;photo:string;pastRole:string;currentRole:string;currentOrg:string;story:string;linkedinUrl?:string;givesBack:string}>`

### CampaignThermometer.tsx

- Render a labelled, reduced-motion-aware progress indicator with goal, verified raised amount, currency and as-of date. Keep pledges separate from confirmed payments and account for reversals.
- Display gift opportunities with documented amounts. Show a donor name only with publication consent. Show match terms only with verified sponsor, ratio, cap, valid dates and source.
- Pass the campaign’s public `siteId` and `campaignId` to `DonationForm`. Validate both against the server-side campaign mapping before creating hosted Checkout. Reconcile gifts through the same ledger.
- The campaign view uses `campaignName`, `currency`, `goalMinor`, `raisedMinor`, `asOf`, `opportunities` and optional verified `match` data. Keep Stripe account configuration on the Worker.

### ParishToolkitDownloads.tsx

- 4-section PDF grid (bulletin inserts | donation drive guides | sermon outlines | fundraiser templates).
- Include title, purpose, accessible format, file size and working links. Verify downloads and offer a readable alternative.
- **Props**: `sections:Array<{type:'bulletin'|'guide'|'sermon'|'template';items:Array<{title:string;useCase:string;url:string;sizeBytes:number;thumbnail?:string;season?:string}>}>`

### LocaleSwitcher.tsx

- Label each language in its native script. Treat browser languages as hints. Keep explicit choices and direct locale URLs authoritative.
- Resolve the equivalent published path by route identity. Store only reviewed root-relative routes in this map. Omit unavailable choices and check RTL direction.

```js
export function localeHref(routes, locale) {
  return Object.hasOwn(routes, locale) ? routes[locale] ?? null : null;
}
```

### HrefLangHead.tsx

- Render reciprocal absolute `hreflang` links in each page's initial HTML, including itself and the corresponding `x-default` fallback. Use the published translation map.
- Verify canonical URLs, document language and direction on each locale. Test switching between two non-default languages without duplicating prefixes.

### Component inventory

Generate the component list from actual exports, required features and each published route. Record missing implementations before build. Use complete Tailwind class names or targeted `@source inline()` entries for otherwise undiscoverable utilities.

## Blog routing with TanStack Router

- Route `/blog` to the index and load only the current page of published post summaries.
- Use [path parameters](https://tanstack.com/router/latest/docs/framework/react/guide/path-params) for `/blog/$slug` and existing dated paths such as `/blog/$year/$slug`. Check the requested year against the publication date.
- Preserve original URLs from `_scraped_content.json`. When two paths identify one article, select a canonical URL and redirect its alias once.
- Verify direct navigation, reload, back navigation, an unknown slug returning HTTP 404 and a dated URL whose year does not match.

## PWA & Print (***EVERY SITE***)

### PWA manifest

- Populate the [manifest example](build-prompts.md) with the real launch route, scope, brand metadata, icons, three distinct screenshots and working shortcuts.
- Include manifest, favicon and 180px Apple touch icon links on every public page. Apply theme and app-capability metadata during server rendering.
- Build a self-contained noindex offline page before [service worker precaching](https://vite-pwa-org.netlify.app/guide/inject-manifest). Check update and recovery behavior with a previously installed client.

### Print stylesheet

Use `@media print` in `src/styles/globals.css`. Hide navigation and floating controls. Preserve the content, source references and contact information. Check contrast, long URLs, expanded disclosures and page breaks in print preview.

### Service worker

- Use the [service worker guide](../08-deploy-and-runtime-verification/service-worker.md) for the shared registration and public offline fallback. Keep personal content and API responses out of shared caches.
- Test first load, offline navigation after activation, the next online visit and a version upgrade. A failed form submission must remain visibly unsent.

### Responsive images

- Use a shared `<picture>` composition with an `<img>` fallback, appropriate alt text, intrinsic dimensions and real variants. Match `sizes` to the layout for width-based `srcset`.
- Load the visible hero promptly. Lazy-load offscreen assets. Check actual image selection at multiple viewport widths and pixel densities.

### SMS deep links

Offer Text beside Call only for confirmed SMS-capable contacts. Require user action to open the messaging app and track only consented clicks.

## Dual-Template Architecture

- **`megabytespace/template.projectsites.dev`** — local business starter with brand slots, conversion tracking and PWA support.
- **`megabytespace/saas-starter`** — SaaS. Hono, D1, Better Auth, Stripe, Inngest and Amazon SES on CF Workers.

Select the image using `_form_data.json.category`. Resolve the available local or SaaS starter path from its manifest.

Follow [template selection](SKILL.md) for category mapping.

## Reproducible dependencies

Use the selected template’s manifest and lockfile for exact versions. Verify React 19, TanStack Router, Vite, Tailwind v4, TypeScript and the shared UI packages against [the stack policy](../rules/frontend-stack.md). Inspect actual exports before generation.

For Bun images run `bun install --frozen-lockfile` against the committed lockfile during image creation. Cache using the lockfile, runtime and platform as inputs. Rebuild the image on a dependency change and smoke-test the generated site without fetching packages at request time.
