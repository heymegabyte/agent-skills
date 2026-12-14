---
name: "template-system"
description: "React 19 + Vite + Tailwind v4 + @theme.tools/ui starter template architecture. Pre-installed in container, customized per build. Component library, routing, animation presets."
updated: "2026-04-24"
---

# Template System

Container pre-bakes `~/template/` — a production-ready React 19 + Vite + Tailwind v4 + @theme.tools/ui starter. The build agent copies it to `~/build/`, writes context files, then customizes. Never generates from scratch.

## Template Structure

```
template/
├── index.html          — entry point, meta tags, GTM snippet placeholder
├── package.json        — declared React, TanStack Router, Tailwind and shared UI dependencies
├── vite.config.ts      — build config, path aliases (@/ → src/)
├── src/theme.css       — Tailwind v4 theme tokens and dark mode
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
│   │   ├── local/      — 16 local business components (see below)
│   │   ├── BlogList.tsx    — paginated blog listing with category filters
│   │   ├── BlogPost.tsx    — full post with TOC, sharing, related posts
│   │   └── DonationForm.tsx — one-time/monthly toggle, Stripe integration
│   ├── hooks/
│   │   ├── useInView.ts    — IntersectionObserver hook
│   │   ├── useSEO.ts       — meta tag management
│   │   └── useServiceWorker.ts — SW registration + offline detection
│   ├── pages/          — route pages (Home, About, Services, Gallery, Contact, FAQ, Blog)
│   ├── hooks/          — useScrollAnimation, useMediaQuery, useInView
│   ├── lib/            — utils.ts (cn helper), constants.ts (brand tokens)
│   └── styles/
│       └── globals.css — @layer reset/base/components/utilities, custom properties, animations
├── public/
│   ├── robots.txt      — template (SITE_URL placeholder)
│   ├── sitemap.xml     — template (SITE_URL placeholder)
│   ├── feed.xml        — Atom RSS feed (generated during build from blog posts)
│   ├── _redirects      — Cloudflare static asset redirect rules (301s for merged/renamed URLs)
├── inspect.js          — post-build checker (validates build output, checks for placeholders)
└── validate-urls.js    — compares original sitemap URLs against new routes + _redirects, exits 1 if any 404
```

## Customization Points

### Brand tokens (`src/theme.css`)

- `primary` → `_brand.json.colors.primary`
- `secondary` → `colors.secondary`
- `accent` → `colors.accent`
- `background` → `colors.background`
- `foreground` → `colors.foreground`

### Font

- `heading` → `_brand.json.fonts.heading`
- `body` → `fonts.body`

### Content slots

SITE_NAME | HERO_HEADLINE | HERO_SUBTEXT | HERO_CTA | PHONE | EMAIL | ADDRESS | HOURS — all replaced with real data from `_research.json`.

### Page generation

- Read `_scraped_content.json` to determine page count and structure.
- **Minimum 4 pages** (Home/About/Services/Contact); never reduce vs original site.
- Blog posts get individual dynamic routes (`/blog/$slug`).
- Use [static asset redirects](https://developers.cloudflare.com/workers/static-assets/redirects/) for asset requests. Handle Worker-served redirects in the Worker and test the response status and destination.
- Register each route in the TanStack Router route tree.

## Animation Presets (Pre-Built)

- **`fade-up`** — translateY(20px)→0, opacity 0→1, 600ms ease-out, IntersectionObserver triggered
- **`fade-in`** — opacity only, 400ms
- **`slide-left/slide-right`** — translateX(±40px)→0, 800ms
- **`scale-in`** — scale(0.95)→1, 500ms
- **`stagger-children`** — each child delays 100ms

All presets respect `prefers-reduced-motion`. Scroll-driven hero parallax via `animation-timeline: scroll()` with `@supports` gate.

### Anti-FOUC reveal gate (***UNIVERSAL — every site with IntersectionObserver reveals***)

`index.html` — FIRST line inside `<head>`, before any `<link>` or `<style>`:

```html
<script>document.documentElement.classList.add('js-reveal-active');</script>
```

`src/index.css`:

```css
html.js-reveal-active main section:not(:has(.hero-rise)),
html.js-reveal-active main [data-reveal] {
  transition: opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1), transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity, transform;
}
html.js-reveal-active main section:not(.reveal-visible):not(.no-reveal):not(:has(.hero-rise)),
html.js-reveal-active main [data-reveal]:not(.reveal-visible) {
  opacity: 0;
  transform: translateY(24px);
}
@media (prefers-reduced-motion: reduce) {
  html.js-reveal-active main section,
  html.js-reveal-active main [data-reveal] {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
```

- `.no-reveal` opt-out for sections whose children animate themselves (e.g. `.hero-rise` stagger).
- `js-reveal-active` required so gate only activates when JS will add `.reveal-visible` — non-JS users see content normally.

## inspect.js (Post-Build Validator)

Runs after `npm run build`. Checks:

1. `dist/` exists with `index.html`
2. No `SITE_NAME`/`HERO_HEADLINE`/`TODO`/lorem placeholders remain
3. All images referenced exist in `dist/assets/`
4. No `console.error`/`console.warn` in source
5. Bundle size under 500KB gzip

Exit code 1 on any failure → the build agent receives diagnostics → fixes → rebuilds.

## Shared UI components

Inspect the installed `@theme.tools/ui` exports before composing buttons, cards, badges, dialogs, mobile menus and carousels. Use [Tailwind v4 theme variables](https://tailwindcss.com/docs/theme) to connect each brand slot to approved tokens. For legacy templates follow the [component migration guide](../rules/shadcn-design-system.md).

## Local Business Component Patterns (***CRITICAL***)

Pre-built in `template/src/components/local/`:

### HeroWithPhoto.tsx

- Full-viewport hero with actual business photo; `assets/hero-*` fills background `object-fit:cover`.
- Dark overlay `rgba(0,0,0,0.55)`.
- Business name in brand font; tagline from `_research.json.marketing.hero_slogans[0]`.
- Twin CTAs: "Call Now" (`tel:` primary gradient) + "Get Directions" (Maps link secondary).
- Mobile: CTAs stack full-width; sticky bottom bar with phone icon persists on scroll.

### ServiceCards.tsx

- Grid from `_research.json.offerings.services[]`; each card: image (keyword-matched from `_image_profiles.json`), name, 2-sentence description, price range.
- Glassmorphism: `bg-white/5 backdrop-blur-md border-white/10`; hover: border-brand-primary + shadow-glow.
- Mobile: horizontal scroll carousel.

### TestimonialCarousel.tsx

- Google Places reviews from `_research.json.trust.reviews[]`; star rating, name, date, truncated text + "Read more on Google →".
- Auto-advances 5s, pause on hover.
- Min 3 reviews or fallback CTA "Be the first to review us →" with Google review link.

### MapEmbed.tsx

- Google Maps iframe from `_research.json.operations.geo` (lat/lng); 100% width, 400px height, `loading="lazy"`.
- Below map: formatted address (clickable → directions), hours grid (today highlighted), parking/transit info.
- Dark mode: `&style=feature:all|element:geometry|color:0x212121`.

### StickyPhoneCTA.tsx

- Mobile-only (`@media (max-width: 768px)`), fixed bottom bar, brand-primary bg, `z-index:50`.
- Hides scroll-down, shows scroll-up; hides when footer visible (IntersectionObserver).
- Min 44px touch target.

### NAPFooter.tsx

- Name/Address/Phone matching JSON-LD exactly; logo, address (Maps link), `tel:`, `mailto:`, hours (collapsible mobile), social icons.
- Schema.org LocalBusiness microdata attributes on each element; canonical NAP source of truth.

### TrustBadges.tsx

- Horizontal row: Google rating, BBB, industry certs, "Licensed & Insured" from `_research.json.trust` + `_citations.json`.
- Lazy-loaded from `assets/badges/`; placed below hero and in footer.

### ReviewCTA.tsx

- "Leave us a review!" card with Google review QR code (`assets/review-qr.svg`) + direct link.
- Star-gate: 4+ → Google, <3 → private feedback form.
- Placed on thank-you and contact pages.

### GalleryGrid.tsx

- Masonry layout of all `assets/` images; lightbox on click (Dialog); lazy-loaded, srcset.
- Caption from `_image_profiles.json.description`; min 12 images visible without scrolling on desktop.

### BeforeAfterSlider.tsx

- CSS clip-path drag comparison; props: `beforeSrc`, `afterSrc`, `labels`; touch-enabled; `prefers-reduced-motion` disables transition; no external deps.

### QuickActions.tsx

- Mobile-only 2×2 grid (`md:hidden`): Phone, MapPin, Calendar, UtensilsCrossed; min 48px targets.
- Each fires `phone_click`, `direction_click`, `booking_click` tracking.

### EmergencyBanner.tsx

- Auto-detects after-hours from `_research.json.operations.hours` vs client timezone.
- Urgent red banner: "After Hours? Call {emergencyPhone}" with `tel:` + `after_hours:true` property.

### SpeedDial.tsx

- FAB bottom-right `z-index:55`; expands to 2-4 actions (phone/email/directions/booking); mobile-only.

### LocalSchemaGenerator.tsx

Utility module. Exports:

- `generateLocalBusinessSchema(research)` → full JSON-LD with `@type`, `name`, `PostalAddress`, `telephone`, `geo`, `openingHoursSpecification`, `image`, `sameAs`, `aggregateRating`, `priceRange`, `areaServed`, `hasMenu`, `paymentAccepted`, `knowsAbout`
- `generateFAQSchema(faqs)`
- `generateBreadcrumbSchema(items)`

### BookingEmbed.tsx

- Wraps Calendly/Acuity/Square iframe OR custom form; props: `provider`, `embedUrl`, `phone`.
- `booking_click` on all interactions; responsive iframe sizing.
- Custom form: name, phone, preferred date, service dropdown, message.

### DonationForm.tsx

- Compose the shared React controls for `/donate` and `/give` using the [Stripe-first donation contract](../06-build-and-slice-loop/stripe-first-donations.md).
- Offer suggested amounts, Custom, monthly and one-time choices, optional tribute and anonymity. Confirm the full total and cadence before continuing to Stripe-hosted Checkout.
- Resolve currencies, limits, supported choices and recipient on the server. Use the single `DonationFormProps` definition below. Keep secondary links under “Other ways to give.”

### BlogList.tsx

- Paginated grid (2-col desktop, 1-col mobile); props: `posts[]` (title, slug, excerpt, date, image, author, readingTime).
- Category filter tabs if >10 posts; RSS link icon in header.

### BlogPost.tsx

- Props: `title, content, date, author, image, readingTime, relatedPosts[]`.
- TOC sidebar for posts >1500 words; Web Share API with fallback; related posts grid.
- JSON-LD BlogPosting schema; `<link rel="canonical">`; previous/next nav.

### RSSFeed

- Not a component — generated as `public/feed.xml` during build; Atom 2.0.
- `<link rel="alternate" type="application/atom+xml">` in `index.html` `<head>`.

## Citation Components (***skill 15 + rules/citations.md***)

### Citation.tsx

- Inline superscript: `<span>children<sup><a href="#refId">[N]</a></sup></span>`.
- N = auto-numbered from `_citations.json`; click → smooth-scroll + 2s highlight.
- Keyboard accessible; mandatory wrapper for any quantitative claim.

## Universal Helper Components

***SHIP IN TEMPLATE — referenced by always.md, MUST exist as code***

`always.md` mandates `<MailLink>`/`<TelLink>`/`<AddressBlock>` + universal hyperlink + lightbox capture-restore + count-up + per-route metadata + route-conditional maps + inline markdown links. None work unless template ships the implementation.

### MailLink.tsx

```tsx
export function MailLink({email, className=''}: {email:string;className?:string}) {
  return <a href={`mailto:${email}`} className={`underline-hover ${className}`}>{email}</a>;
}
```

Never hand-code `<a href="mailto:...">` ad-hoc — always import this.

### TelLink.tsx

Strips formatting to E.164 in `href`, renders formatted display text:

```tsx
const e164 = '+1' + phone.replace(/\D/g,'').replace(/^1/,'');
return <a href={`tel:${e164}`} className={`underline-hover ${className}`}>{phone}</a>;
```

Pair with optional `sms:` button per always.md.

### AddressBlock.tsx

- Bordered card with map-pin SVG; three size variants.
- Props: `lines: string[]; label?: string; mapsQuery?: string; mapsMode?: 'dir'|'search'; size?: 'sm'|'md'|'lg'`
- `mapsMode='dir'` → `https://www.google.com/maps/dir/?api=1&destination=<urlencoded>` (default for street addresses)
- `mapsMode='search'` → `https://www.google.com/maps/search/?api=1&query=<urlencoded>` (PO Boxes / no-direction-target)
- Whole tile is click target (per always.md "tile-as-link" rule); `target="_blank" rel="noopener"`.

### Lightbox.tsx (overflow-lock + viewport-fixed root + explicit scroll-restore)

Fixes both lightbox-renders-at-page-top AND close-jumps-to-top bugs.

YARL portal mount with `overflow:hidden` body lock + scrollbar-gutter compensation + forced `position:fixed; inset:0; zIndex:9999` on YARL root + capture-scrollY-at-open + `window.scrollTo(0, scrollY)` on cleanup.

**NEVER use the `body.style.position='fixed'; top=-${scrollY}` shift pattern** — YARL's portal child resolves `position:fixed` against the displaced body's containing block, causing the lightbox to render at page-top (offset by `-scrollY`) instead of the viewport.

**Pure `overflow:hidden` alone is ALSO insufficient** — some browsers (Safari iOS, some Chrome variants) lose scroll position during YARL portal mount focus management.

**Belt-and-suspenders**: capture `scrollY` at open AND explicitly call `window.scrollTo(0, scrollY)` in cleanup.

Correct pattern:

```tsx
useEffect(() => {
  if (!open) return;
  const body = document.body; const html = document.documentElement;
  const scrollY = window.scrollY || window.pageYOffset || 0;
  const scrollbarWidth = window.innerWidth - html.clientWidth;
  const original = { htmlOverflow: html.style.overflow, bodyOverflow: body.style.overflow, paddingRight: body.style.paddingRight, scrollBehavior: html.style.scrollBehavior };
  html.style.scrollBehavior = 'auto';
  html.style.overflow = 'hidden'; body.style.overflow = 'hidden';
  if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
  return () => {
    html.style.overflow = original.htmlOverflow; body.style.overflow = original.bodyOverflow;
    body.style.paddingRight = original.paddingRight;
    window.scrollTo(0, scrollY); // explicit restore — defense against any browser/React state that lost the scroll
    html.style.scrollBehavior = original.scrollBehavior;
  };
}, [open]);
// YARL props:
// portal={{ root: document.body }}
// styles={{ root: { '--yarl__color_backdrop': 'rgba(8,0,12,0.94)', position: 'fixed', inset: 0, zIndex: 9999 } }}
```

- `paddingRight = scrollbarWidth` prevents content reflow when scrollbar disappears.
- `scrollBehavior='auto'` defeats global `html { scroll-behavior: smooth }` — set BEFORE `window.scrollTo()`.
- Mount in Layout; wrap all major image groups with `[data-gallery="<id>"]` (services|gallery|team|blog hero|testimonials|before-after).
- Bundle MUST contain `data-zoomable` AND `data-gallery` strings (verified by `build_validators.ts`).
- Lightbox-eligible: `kind!=logo AND dims≥1024×768 AND quality_score≥7` — logo grids use grayscale→color hover.

**Reference fixes**: njsk.org 2026-05-01 (body-shift → overflow-lock + viewport-fixed); njsk.org 2026-05-02 (added explicit `window.scrollTo` restore).

### FullWidthMap.tsx (route-conditional, per skill 15 §Quality Bar(2))

- Used ONLY on `/contact` AND `/mass-schedule` (or equivalent location-pages).
- Full-bleed (negative margin or `100vw` width); 560px height, `loading="lazy"`, `referrerpolicy="no-referrer-when-downgrade"`.
- Below map: `<AddressBlock size="lg">` + "Get Directions →" deep link + hours grid.
- NEVER use on home/about/services — those use `<MapEmbed>` with `max-w-*` or `<StylizedMap>`.

### StylizedMap.tsx (route-conditional alternate)

- Hand-drawn SVG neighborhood/region with brand-color paths, business pin, decorative streets — no iframe.
- Used on home hero overlay, footer mini-map, section thumbnails; renders at any size, no LCP cost.

### PageHead.tsx + page-meta.ts (HARD GATE per rules/per-route-metadata.md)

Central `RouteMetadata` registry for every route. Template ships `src/data/page-meta.ts`:

```ts
import type { RouteMetadata } from '@/types/route-metadata'; // matches per-route-metadata.md interface
export const routes: Record<string, RouteMetadata> = {
  '/':            { path:'/', title:'…', description:'…', canonical:'…', themeColor:'…', applicationName:'…', appleMobileWebAppTitle:'…', og:{…}, twitter:{…}, jsonLd:[…] },
  '/about':       { … },
  '/contact':     { … },
  '/donate':      { … },
  '/blog':        { … },
};
export function meta(path: string): RouteMetadata {
  if (routes[path]) return routes[path];
  // dynamic blog routes: /blog/:slug → derive from blog post data
  if (path.startsWith('/blog/')) return buildBlogMeta(path);
  return routes['/']; // fallback (validator catches missing entries pre-deploy)
}
```

- `PageHead.tsx` subscribes to `useLocation()`, swaps `document.title` + every `<meta>` + `<link rel="canonical">` + JSON-LD `<script>` tags.
- ALSO emit static `<head>` per route during build (vite-react-ssg or per-route HTML pre-render) — client swap is fallback only.
- Validator `scripts/validate-route-metadata.mjs` greps `dist/**/*.html` for required fields + uniqueness, fails build on miss.

### CountUp.tsx

- IntersectionObserver+rAF, `threshold:0.5`, ease-out cubic; `prefers-reduced-motion` jumps to final.
- Suffix (`+`/`%`/`x`) renders OUTSIDE animated digit node (NEVER inside — `5,000+` ticking through `1,234+` looks broken).
- Reuse from skill 11 reference impl.

### renderInline.ts (markdown link parser — FAQ/blog/donate-FAQ/AddressBlock children)

```ts
export function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = []; const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0; let m: RegExpExecArray | null; let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const [, label, url] = m; const ext = /^https?:/.test(url); const tel = url.startsWith('tel:'); const mail = url.startsWith('mailto:');
    parts.push(<a key={key++} href={url} className="underline-hover" {...(ext ? { target:'_blank', rel:'noopener noreferrer' } : {})}>{label}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
```

Auto-detects `mailto:`/`tel:`/`http`/internal. Plain-text mode if no matches.

### Universal underline-hover sweep (global CSS, ships in `src/index.css`)

***EXACTLY ONE UNDERLINE PER LINK, color follows context***

Three non-negotiable structural rules:

1. Block lives at END of `index.css` OUTSIDE `@layer components` so `text-decoration: none !important` beats Tailwind utilities.
2. `::after` uses `background: currentColor` NOT a hardcoded brand var — sweep matches link's text color in any context.
3. NEVER set `color` on the auto-apply selector — let the link inherit from parent.

Canonical block:

```css
/* OUTSIDE @layer components — at end of index.css */
.underline-hover,
.blog-paragraph a, .blog-lead a, .blog-heading a, .blog-quote a, .blog-callout a,
main p a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg)),
main li a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg)),
main h2 > a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg)),
main h3 > a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg)) {
  position: relative;
  text-decoration: none !important;
  transition: color 0.2s ease, opacity 0.2s ease;
}
.underline-hover::after,
.blog-paragraph a::after, .blog-lead a::after, .blog-heading a::after, .blog-quote a::after, .blog-callout a::after,
main p a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg))::after,
main li a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg))::after,
main h2 > a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg))::after,
main h3 > a:not([class*="btn-"]):not([data-no-underline]):not(:has(img)):not(:has(svg))::after {
  content: "";
  position: absolute; z-index: 1; pointer-events: none;
  left: 51%; right: 51%; bottom: -2px;
  background: currentColor;
  height: 1px; opacity: 0.6;
  transition: left 0.3s ease-out, right 0.3s ease-out, opacity 0.2s ease;
}
.underline-hover:hover::after, .underline-hover:focus-visible::after,
.blog-paragraph a:hover::after, .blog-paragraph a:focus-visible::after,
/* …same group for every selector above… */ {
  left: 0; right: 0; opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .underline-hover::after, .blog-paragraph a::after /* etc */ { transition: none; }
}
```

- `:not(:has(img)):not(:has(svg))` prevents sweep under image/icon links.
- `[data-no-underline]` escape hatch for per-component opt-out.
- Hash-link scroll-margin: `[id] { scroll-margin-top: 5.5rem } @media (min-width: 640px) { [id] { scroll-margin-top: 7rem } }` in `@layer base`.

## Three-Site Review Templates

***2026-05-02 cycle — lonemountainglobal/njsk/nyfoldingbox 13-critique generalization***

Ships in `template/src/components/` and `template/src/lib/`. Each maps to a `validate-*.mjs` gate.

### BrandLogo.tsx (transparent-variant `<picture>` swap)

Renders `<BrandLogo variant="auto"|"dark"|"light" container="header"|"footer"|"hero">` in every container with potential bg-luminance mismatch.

Reads `_brand.json.logo.{transparent_dark, transparent_light, original}`, emits `<picture>` with `<source media="(prefers-color-scheme: dark)">` swap.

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

### XIcon.tsx (official X brand path)

```tsx
export function XIcon({ className = "h-5 w-5", ...props }: React.SVGAttributes<SVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-label="X (formerly Twitter)" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  );
}
```

Social-icon barrel `template/src/components/icons/index.ts` exports `XIcon` NOT `TwitterIcon`.

**Validator** (`validate-x-not-twitter.mjs`) greps `dist/**/*.{html,js}` for `viewBox="0 0 24 24"` paths starting `M23.643 4.937` (legacy Twitter bird) — any match=fail.

### FullBleedSection.tsx

```tsx
export function FullBleedSection({ children, className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`relative w-screen left-1/2 right-1/2 -mx-[50vw] ${className}`}
      style={{ marginLeft: 'calc(50% - 50vw)', marginRight: 'calc(50% - 50vw)' }}
      {...props}
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">{children}</div>
    </section>
  );
}
```

- Double-mechanism (Tailwind classes + inline `style`) survives Tailwind purge AND parent `overflow-x: hidden`.
- Inner `<div class="max-w-7xl">` re-centers content; outer `<section>` bg extends edge-to-edge.

**Validator** (`validate-full-bleed-sections.mjs`): every `<section data-fullbleed>` asserts `getBoundingClientRect().width === window.innerWidth` at 6bp.

### ExpandableCard.tsx (FLIP animation, no-crop-on-expand)

CSS Grid `grid-template-rows: 0fr → 1fr` transition; `onTransitionEnd` removes `overflow:hidden` after expand.

**Critical**: NEVER leave `overflow: hidden` on expanded state — absolute-positioned children get clipped.

```tsx
const [expanded, setExpanded] = useState(false);
const [transitionDone, setTransitionDone] = useState(false);
const overflowClass = expanded && transitionDone ? 'overflow-visible' : 'overflow-hidden';

<article className={`expandable-card grid transition-[grid-template-rows] duration-500 ease-out ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
  <div className={`${overflowClass}`} onTransitionEnd={() => setTransitionDone(expanded)}>
    {children}
  </div>
</article>
```

FLIP fallback for complex layouts:

- **First** — capture `getBoundingClientRect()`
- **Last** — set state
- **Invert** — via `transform: translateY(<delta>) scale(<ratio>)`
- **Play** — via `transition: transform 500ms`

**Validator** (`validate-expandable-card-no-crop.mjs`): Playwright clicks each `[data-expandable]`, waits 600ms, asserts `scrollHeight === clientHeight` AND no absolute descendant clipped by `overflow:hidden`.

### R2AssetRewriter (build-time CDN rewrite)

```js
// Vite plugin
export function r2AssetRewriter(): Plugin {
  return {
    name: 'r2-asset-rewriter',
    enforce: 'post',
    async transform(code, id) {
      if (!/\.(tsx?|jsx?|html|css)$/.test(id)) return null;
      const cdnHosts = ['cdn.shopify.com','squarespace-cdn.com','wp.com','wixstatic.com','imgix.net'];
      const re = new RegExp(`https?://([^/]*?)(${cdnHosts.join('|')})/[^"'\\s)]+`, 'g');
      const downloads: string[] = [];
      const out = code.replace(re, (match) => {
        const localPath = `/assets/migrated/${sha256(match).slice(0,16)}.${guessExt(match)}`;
        downloads.push(`${match}|${localPath}`);
        return localPath;
      });
      if (downloads.length) await batchDownload(downloads, 'public/assets/migrated/');
      return out;
    }
  };
}
```

Build pipeline: scrape source CDN URLs → download to `public/assets/migrated/<hash>.<ext>` → rewrite references → R2 self-host under `<slug>/assets/migrated/`.

**Validator** (`validate-no-cdn-hotlinks.mjs`) greps `dist/**/*.{html,js,css}` for `cdnHosts[]` — any match=fail.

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

***ships with every nonprofit/multi-locale template — see [[page-set-expansion]]***

Per `[[page-set-expansion]]` § Nonprofit standard+jewel set + `[[i18n-by-demographics]]` ACS-driven locale mirrors + `[[source-site-enhancement]]` union-output rebuild rule. Pre-baked in `template/src/components/jewels/` + `template/src/components/locale/`.

Validator `validate-jewel-components.mjs` confirms every jewel exists pre-build for `_research.json.category === 'non-profit'`.

### FinancialBreakdown.tsx

- 4-bar program/admin/fundraising/infrastructure horizontal chart; bars animate via `<CountUp>` on IntersectionObserver.
- Percentages cited from Form 990/GuideStar/Charity Navigator (rules/citations.md APA refId).
- Form 990 PDF download `<a href="/documents/form-990-{year}.pdf" download>` with file-size + audit date.
- Charity Navigator badge linked to `https://www.charitynavigator.org/ein/{ein}`.
- **Props**: `allocations:Array<{label:string;pct:number;refId:string}>; form990Url:string; form990Year:number; charityNavigatorRating?:1|2|3|4; ein:string`

### PlannedGivingGrid.tsx

- 5-card grid (bequest | IRA-QCD | DAF | stock | charitable-gift-annuity); each: icon + 1-sentence pitch + tax-benefit + "Learn more →" link.
- Sample bequest language `<pre><code>` with copy-button.
- Planned-giving-officer contact card (`<MailLink>` + `<TelLink>` + headshot + bio).
- **Props**: `ein:string; orgName:string; officer:{name:string;email:string;phone:string;photo:string;bio:string}`

### WaysToGiveTaxonomy.tsx

- 10-path card grid linking `/donate` | `/donate/recurring` | `/donate/major-gift` | `/planned-giving` | `/donate/in-kind` | `/donate/stock` | `/donate/crypto` | `/donate/vehicle` | `/donate/employer-match` | `/donate/tribute`.
- Groups by giving-vehicle-class (cash/securities/legacy/non-cash/match); mobile: horizontal scroll.
- **Props**: `enabledPaths:Array<{slug:string;label:string;benefit:string;icon:LucideIcon}>`

### PartnerLogoWall.tsx

- Grayscale→color-on-hover logo grid grouped by partner-type (foundations | corporate | government | community | media).
- Hover reveals relationship tooltip + outbound link + verified-since year. Logos NEVER lightboxed.
- **Props**: `partners:Array<{type:string;name:string;logo:string;url:string;relationship:string;since:number}>`

### PressMentions.tsx

- Outlet logo + headline + date + 1-paragraph paraphrase + outbound link; reverse-chronological; filter by outlet; JSON-LD `NewsArticle` array.
- **Props**: `mentions:Array<{outlet:string;outletLogo:string;headline:string;date:string;paraphrase:string;url:string}>`

### TestimonialCarousel.tsx (extended)

Existing Google-reviews spec PLUS consent-tagged guest/volunteer/donor stories:

- Filter by `<source type="guest"|"volunteer"|"donor"|"alumni"|"partner">`.
- Each story: `consent:{signed_date:string; renewable:boolean}` — un-consented stories never render.
- Photo or initial-tile + name (or "Name withheld") + role + 2-sentence quote + outcome stat with citation.
- Auto-advances 5s, pause on hover, swipe on mobile.
- **Props**: `stories:Array<{source:string;name:string;photo?:string;role:string;quote:string;outcome?:{stat:string;refId:string};consent:{signed_date:string;renewable:boolean}}>`

### TranscriptPlayer.tsx

- Paired audio/video + transcript blocks `{timestamp; speaker; text}` as scrollable side panel with click-to-seek.
- Chapters on scrubber + chapter-list; VTT + SRT downloads; search-within-transcript; speaker-color-coding.
- **Props**: `mediaUrl:string; mediaType:'audio'|'video'; chapters:Array<{title:string;start:string}>; transcript:Array<{timestamp:string;speaker:string;text:string}>; vttUrl:string; srtUrl:string`

### AlumniGrid.tsx

- Card grid: past-role at org → current-role elsewhere → "still gives back" story; filter by program/decade.
- **Props**: `alumni:Array<{name:string;photo:string;pastRole:string;currentRole:string;currentOrg:string;story:string;linkedinUrl?:string;givesBack:string}>`

### CampaignThermometer.tsx

- Render a labelled, reduced-motion-aware progress indicator with goal, verified raised amount, currency and as-of date. Keep pledges separate from confirmed payments and account for reversals.
- Display gift opportunities with documented amounts. Show a donor name only with publication consent. Show match terms only with verified sponsor, ratio, cap, valid dates and source.
- Pass the campaign’s public `siteId` and `campaignId` to `DonationForm`. Validate both against the server-side campaign mapping before creating hosted Checkout. Reconcile gifts through the same ledger.
- The campaign view uses `campaignName`, `currency`, `goalMinor`, `raisedMinor`, `asOf`, `opportunities` and optional verified `match` data. Keep Stripe account configuration on the Worker.

### ParishToolkitDownloads.tsx

- 4-section PDF grid (bulletin inserts | donation drive guides | sermon outlines | fundraiser templates).
- Thumbnail + title + use-case + file-size + `<a download>` + view-count; filter by season.
- **Props**: `sections:Array<{type:'bulletin'|'guide'|'sermon'|'template';items:Array<{title:string;useCase:string;url:string;sizeBytes:number;thumbnail?:string;season?:string}>}>`

### LocaleSwitcher.tsx

- Dropdown with flag emoji/SVG + native language name (e.g. "Español" not "Spanish").
- Auto-detect via `Accept-Language` + `navigator.languages[]`; persist in `localStorage['locale']` + `cookie 'NEXT_LOCALE'`.
- Manual override fires `locale_change` event + reloads to `/{locale}{currentPath}`.
- **Props**: `currentLocale:string; locales:Array<{code:string;nativeName:string;flag:string;rtl?:boolean}>`

### HrefLangHead.tsx

- Emits `<link rel="alternate" hreflang>` for every locale + `x-default` per route.
- Mounted inside `<PageHead>` — static-prerender required; NOT script-injected.
- Reads `locales[]` from `_research.json.i18n.locales` (populated by `[[i18n-by-demographics]]` ACS pipeline).
- **Props**: `baseUrl:string; locales:string[]; currentPath:string`

### Component count

39 total in template:

- 16 local
- BlogList + BlogPost + DonationForm[expanded]
- Citation + ReferencesList + SourcedStat
- MailLink + TelLink + AddressBlock + Lightbox
- FullWidthMap + StylizedMap + PageHead + CountUp + renderInline-helper
- 11 jewel/locale: FinancialBreakdown + PlannedGivingGrid + WaysToGiveTaxonomy + PartnerLogoWall + PressMentions + TranscriptPlayer + AlumniGrid + CampaignThermometer + ParishToolkitDownloads + LocaleSwitcher + HrefLangHead
- TestimonialCarousel extended in place

Update tailwind safelist + index exports + `validate-route-metadata.mjs` registry + `validate-jewel-components.mjs`. Validator `scripts/validate-template-components.mjs` greps `template/src/components/` to confirm every helper exists pre-build.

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

`@media print` in `index.css`:

- Hide nav/footer/sticky-cta/speed-dial.
- White bg, black text; show link URLs via `a[href]::after`; `img max-width 100%`.

### Service worker

- Use the [service worker guide](../08-deploy-and-runtime-verification/service-worker.md) for the shared registration and public offline fallback. Keep personal content and API responses out of shared caches.
- Test first load, offline navigation after activation, the next online visit and a version upgrade. A failed form submission must remain visibly unsent.

### Responsive images

- `<ResponsiveImage>` in `src/components/local/`.
- `<picture>` with AVIF→WebP→fallback, srcset 320/640/1280/1920w, blur placeholder, dominant color.
- Hero: `eager` prop; everything else: lazy. Built on skill 12 image-optimization.md pipeline.

### SMS deep links

- Every `tel:` link paired with `sms:` option; track as `sms_click`.
- Mobile: "Call" and "Text" buttons side by side.

## Dual-Template Architecture

- **`megabytespace/template.projectsites.dev`** — local business (this template). 19 components, CSS var brand slots, conversion tracking, PWA.
- **`megabytespace/saas-starter`** — SaaS. Hono, D1, Better Auth, Stripe, Inngest and Amazon SES on CF Workers.

Container selects from `_form_data.json.category`: local categories → `~/template-local`; SaaS categories → `~/template-saas`.

See SKILL.md "Dual-Template Architecture" for full selection logic.

## Reproducible dependencies

Use the selected template’s manifest and lockfile for exact versions. Verify React 19, TanStack Router, Vite, Tailwind v4, TypeScript and the shared UI packages against [the stack policy](../rules/frontend-stack.md). Inspect actual exports before generation.

For Bun images run `bun install --frozen-lockfile` against the committed lockfile during image creation. Cache using the lockfile, runtime and platform as inputs. Rebuild the image on a dependency change and smoke-test the generated site without fetching packages at request time.
