---
name: "per-route-metadata"
description: "Static head metadata contract per route. RouteMetadata interface, server-rendered <head> template, per-route OG image (Satori-rendered, never hero photo reuse), generous internal linking, publication+external-source linking patterns."
updated: "2026-12-21"
---

# Per-Route Static Head Metadata (***BUILD-BREAKING — EVERY ROUTE***)

For every public page render metadata in the initial SSG or SSR response. Check client navigation separately. Protect private data with authorization and keep private URLs out of the public inventory. A robots directive cannot provide access control.

## RouteMetadata Interface (SSOT — type-checked at build)

```ts
interface RouteMetadata {
  route: string; slug: string;
  title: string; description: string; canonicalUrl: string;
  siteName: string; locale: string;
  type: 'website'|'article'|'profile'|'product'|'service'|'local_business'|'nonprofit';
  keywords: string[];
  image: { url: string; secureUrl: string; width: 1200; height: 630; alt: string; mimeType: 'image/jpeg'|'image/png'|'image/webp' };
  twitter: { card: 'summary_large_image'; title: string; description: string; image: string; imageAlt: string };
  jsonLd: Record<string, unknown>[];
  robots: { index: boolean; follow: boolean };
}
```

Use a typed route inventory and one factory for static and dynamic pages. Compare the TanStack Router inventory with published data and the sitemap. Fail on missing entries or fallback homepage metadata. Test unknown paths and unpublished records separately.

## Per-route head template

Render these fields through the shared SEO helper. Escape text and attribute values, validate canonical and image origins and emit only one owner per field. Map internal page types to supported Open Graph types and render literal robots tokens from booleans. Use the approved brand token for `brandThemeColor`.

```ts
export function headValues(meta: RouteMetadata) {
  return {
    ogType: ['article', 'profile'].includes(meta.type) ? meta.type : 'website',
    index: meta.robots.index ? 'index' : 'noindex',
    follow: meta.robots.follow ? 'follow' : 'nofollow',
    jsonLd: JSON.stringify(meta.jsonLd).replaceAll('<', '\\u003c'),
  };
}
```

Insert only serialized JSON as raw script data. Never interpolate arbitrary HTML there. Omit an empty script and fail the gate if required data is missing.

```html
<title>{{title}}</title>
<meta name="description" content="{{description}}" />
<link rel="canonical" href="{{canonicalUrl}}" />
<meta property="og:title" content="{{title}}" />
<meta property="og:description" content="{{description}}" />
<meta property="og:type" content="{{ogType}}" />
<meta property="og:url" content="{{canonicalUrl}}" />
<meta property="og:site_name" content="{{siteName}}" />
<meta property="og:locale" content="{{locale}}" />
<meta property="og:image" content="{{image.url}}" />
<meta property="og:image:secure_url" content="{{image.secureUrl}}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:type" content="{{image.mimeType}}" />
<meta property="og:image:alt" content="{{image.alt}}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="{{twitter.title}}" />
<meta name="twitter:description" content="{{twitter.description}}" />
<meta name="twitter:image" content="{{twitter.image}}" />
<meta name="twitter:image:alt" content="{{twitter.imageAlt}}" />
<meta name="robots" content="{{index}}, {{follow}}" />
<script type="application/ld+json">{{jsonLd}}</script>
<meta name="theme-color" content="{{brandThemeColor}}" />
<meta name="application-name" content="{{siteName}}" />
<meta name="apple-mobile-web-app-title" content="{{siteName}}" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
```

## Per-Route OG Image (***1200×630 — DESIGNED CARD, NEVER HERO PHOTO***)

- **Generate with Satori preferred** — edge-rendered, deterministic, brand-card layout: title + sitelogo + accent gradient + tagline + brand watermark
- **Fallback** — gpt-image-2 with brand colors + business name + tagline + logo bottom-right
- **NEVER** — reuse homepage hero photo as OG image — must be a designed card
- **Store at** `r2://sites/<slug>/og/<route-slug>.jpg` (≤100KB, JPEG q=85, 1200×630)
- Each route gets a unique card
- **Build gate** — GET each public card, verify 200, actual image bytes, size ≤100KB and decoded dimensions 1200×630

## Contextual internal links

Use crawlable links and descriptive anchors. Aim for three useful internal destinations, or five on substantial pages with enough relevant material. Verify links and fragments. Never pad a short page with unrelated destinations. For institutions, journals or events link the most relevant authoritative source.

## Publication / External-Source Linking (***FOR PORTFOLIO/ACADEMIC/PRESS LISTINGS***)

When site lists publications, papers, articles, talks, press, awards, podcasts, each item card MUST contain:

1. Original summary of about 40 words based on a verified, accessible source
2. Deep-link to original (`target="_blank" rel="noopener"`)
3. Hyperlinked source name (journal / publisher / conference) → its homepage or DOI

### Rules

- NEVER import direct quoted abstracts (SEO duplicate-content risk + copyright)
- Summary = our paraphrase
- Date + author + type + ISBN (if any) extracted as structured metadata (BlogPosting / Article / ScholarlyArticle JSON-LD)

### Build gate

Every publication card has summary + outbound link + source-name link OR fail.

## Publication Item Schema

```ts
interface PublicationItem {
  title: string; summary: string;  // ~40 words paraphrase, NEVER quoted abstract
  authors: string[]; date: string;
  source: { name: string; url: string };  // journal homepage, conference site
  deepLink: string;  // direct link to article/DOI
  type: 'paper'|'article'|'talk'|'book_chapter'|'podcast'|'press';
  isbn?: string; doi?: string;
}
```

## Sub-Page Type Mapping

- **homepage** → `website`
- **individual bio** → `profile`, general team and about pages → `website`
- **service / product detail** → `service` / `product`
- **blog post** → `article`
- **restaurant / salon / clinic** → `local_business`
- **nonprofit** → `nonprofit`

### JSON-LD schema by type

- **home** — WebSite + Organization
- **bio** — Person + ProfilePage
- **service** — Service + Organization
- **article** — BlogPosting + BreadcrumbList
- **local** — LocalBusiness + PostalAddress + GeoCoordinates
- **nonprofit** — NGO + Organization

Use BreadcrumbList where the page has a real hierarchy. Verify all names, locations and relationships before including them.

## Anchor Text Variation (anti-templating)

Use consistent wording for the same navigation destination. In narrative text, describe the specific resource, such as “Boston University doctoral program”. Avoid forced variation.

## Validator: validate-route-metadata.mjs

Use the project validator when present or implement equivalent checks in the build gate. Exercise a direct request and a client navigation.

- Compare HTTP status, visible H1, title and description with the route record. Treat 50–60 and 120–156 characters as local editorial targets.
- Check the [canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [Open Graph](https://ogp.me/) fields and social image against the intended public destination.
- Parse each JSON-LD script. Require accurate entities consistent with the visible page. One graph can describe multiple entities. Reject fabricated claims and [unsupported markup](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Check the rendered page for duplicate head entries and stale metadata after navigation. Confirm an unknown path returns 404 and a private path exposes no record details.
