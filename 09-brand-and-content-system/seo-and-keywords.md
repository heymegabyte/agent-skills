---
name: "SEO and Keywords"
version: "1.2.0"
updated: "2026-12-21"
description: "Full SEO engine: keyword research, competitor analysis, per-page primary+longtail targeting, Yoast-level checks, schema markup, internal linking, pSEO at scale. Runs every build."
---

# SEO and Keywords

Plan each public page around one reader task. A primary phrase and one or two longer variants help organize research. Use actual language from customers and search data. Exclude private, transactional and intentionally unindexed routes from keyword targets.

## Keyword research workflow

### Step 1. Seed from the product

Start with a working feature, the audience and the task. A container host might answer “how to deploy a container” in documentation and “container hosting costs” on pricing. Check the product supports each claim before creating a brief.

### Step 2. Expand with approved data sources

#### Google Autocomplete

Use [predictions](https://support.google.com/websearch/answer/7368877?hl=en) as wording ideas. Record locale, date and seed. Predictions can vary by context and do not measure demand. Avoid relying on undocumented endpoints or bulk automated requests to Google Search.

#### Other tools

- [Search Console](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) supplies observed clicks, impressions, CTR and average position for authorized properties. Record the date range, country, device, search type, page and query filters. The API can omit rows.
- [Google Trends](https://support.google.com/trends/answer/4365533?hl=en) gives relative interest within the selected comparison. A missing value does not establish zero demand.
- [DataForSEO](https://docs.dataforseo.com/v3/keywords_data/google_ads/search_volume/live/) provides market-specific estimates. Separate paid competition and CPC from organic difficulty. Preserve capture date, geography, language and source.

### Step 3. Compare competing answers

1. Start with 3–5 relevant alternatives. Expand to 5–10 for the project’s full competitive review.
2. Compare permitted public pages, navigation and sitemaps. Record the query, intent, URL, title, main heading, helpful evidence, missing details and observation date.
3. Require dated search-result observations or licensed data before reporting ranking gaps. Existence in a sitemap only establishes that a publisher lists the URL.

### Step 4. Select a destination

| Evidence | Editorial action |
| --- | --- |
| Strong product fit and an existing useful route | Improve the route and connect related supporting content. |
| Distinct task supported by original evidence | Create a new page with a clear outcome. |
| Overlapping intent and interchangeable answers | Consolidate, redirect retired URLs and update internal links. |
| High estimated volume with weak relevance or no evidence | Leave the topic out of the release. |

## Per-page Yoast checklist

Treat the green score and numerical thresholds as local editorial checks. Confirm the installed Yoast version and supported language before reporting plugin results.

- Write a specific, unique [title](https://developers.google.com/search/docs/appearance/title-link) and [meta description](https://developers.google.com/search/docs/appearance/snippet). Aim for 50–60 and 120–156 characters respectively. Put the main topic early where natural. Google may display different wording.
- Use a short readable URL, one descriptive H1 and logically nested subheadings. Preserve established URLs unless a migration includes redirects and updated links.
- Answer the task early, ideally in the first 100 words. Treat the local 0.4–2.2% keyphrase range as a diagnostic only. Remove repeated wording when it distracts from meaning.
- Apply the [content skill](../23-content-seo/SKILL.md) for length by page type. New blog and reference articles require 2,000 substantive words. Landing and programmatic templates target 1,500–2,000+ where warranted.
- Supply image dimensions, meaningful filenames and [purpose-appropriate alternatives](https://www.w3.org/WAI/tutorials/images/). Use empty alt text for decorative images. Target optimized WebP or AVIF under 200 KB where quality allows. Lazy-load below the fold and prioritize the actual LCP asset.
- Aim for three useful internal links and one or two authoritative citations where claims need evidence. Use descriptive anchors. Make external destinations and any new windows clear.
- Use the [route metadata contract](per-route-metadata.md) to check HTTPS, mobile layout, indexability, [canonical signals](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), social previews and structured data against visible facts.

## Readability review

### Nine house checks

Use [Yoast readability analysis](https://yoast.com/yoast-seo-readability-analysis/) where supported. Run human review for clarity and factual accuracy.

1. Target English Flesch Reading Ease of 60 or above for general prose.
2. Aim for sentences averaging 20 words or fewer.
3. Prefer paragraphs of two to four sentences, usually under 150 words.
4. Aim for less than 10% passive voice where the actor is clear.
5. Review transitions against a 30% goal without adding filler.
6. Flag three successive sentences starting with the same word.
7. Consider subheadings every 200–300 words.
8. Check that the main text answers the page’s task.
9. Verify one visible H1 under the site template contract.

### By section

For English, target 80+ for hero and action copy, 60–65 for general body copy, 40–50 for specialist documentation, 50+ for legal explanations and 70+ for errors. Short labels and translations require human review. Preserve precise terms, accessibility and legally reviewed meaning.

## Programmatic SEO

Publish a route only when it helps the reader complete a distinct task. Use a stable source record, original evidence, canonical URL, freshness owner and removal policy. For each location confirm a real service area, availability and locally relevant details. Avoid [doorways and scaled low-value pages](https://developers.google.com/search/docs/essentials/spam-policies).

### Internal linking strategy

- Link from the homepage through category pages to detail pages. Connect articles to relevant products and related guidance. Use [crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) with useful anchor text.
- Crawl the built site from the homepage. Compare reachable internal destinations to the intended public inventory. Flag orphan pages, redirect chains, broken fragments and links to duplicate variants.

## SEO audit on every deploy

1. Check production response codes and redirects against the route inventory. Test an unpublished URL as a negative control. Verify private and excluded URLs remain outside the sitemap.
2. Inspect initial HTML and hydrated output in Playwright. Compare title, description, H1, canonical, locale alternates, Open Graph, social cards, visible copy, image alternatives and structured data with the approved record.
3. Fetch robots.txt and [sitemap.xml](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Validate actual content, preferred URLs and meaningful lastmod dates. Reject placeholder text and accidental exclusion of intended public content.
4. Compare lab performance to project budgets. Where field data exists, assess [Core Web Vitals](https://web.dev/articles/vitals) separately for mobile and desktop at the 75th percentile. Good thresholds are LCP ≤2.5 seconds, INP ≤200 ms and CLS ≤0.1.
5. Record release ID, routes, timestamps, failures, fixes and retest evidence. Check subsequent indexing and traffic in Search Console. A passing browser test does not establish indexing.

## API access and cost

Inventory approved Search Console, Trends, DataForSEO and licensed SERP sources. For VebAPI, Serper or self-hosted SearXNG, verify availability, upstream terms and coverage before relying on them. Check current quotas, pricing units and budgets. Estimate request count including pagination and retries. Reuse permitted fresh captures and disclose missing data.

## Google Search guidance

Follow the [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) and [people-first guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content). Provide original examples, clear authorship and evidence. Avoid keyword stuffing and meta-keyword work. Do not attribute traffic changes to a specific update from timing alone.

## Long-tail research

Test task, audience and constraint variants against actual data. Compare short and long queries with matching locale and time range. Record whether data is final and compare equivalent weekdays. Exclude sensitive queries from shared reports. Never treat the sum of visible query rows as the complete property total. A local triage filter of more than ten impressions and average position beyond ten can flag pages for review. Check intent, sample size, seasonality and conversion quality before prioritizing.

## Research before writing

Start with 5–10 candidates. Record volume source, relevance, estimated difficulty, audience and original contribution. Select a primary phrase and two or three related ideas. Assign the reader task to a destination, then outline the answer. Link to the [blog workflow](https://github.com/heymegabyte/agent-skills/blob/main/skills/blog-publishing/SKILL.md) for production editorial briefs.

## Keyword-to-page map

```json
[
  {"url": "/pricing", "locale": "en", "primary": "container hosting costs", "related": ["monthly hosting estimate"], "intent": "compare plans"},
  {"url": "/docs/deploy", "locale": "en", "primary": "deploy a container", "related": ["first deployment"], "intent": "deploy a working service"}
]
```

Keep the associated evidence capture, owner and review date with the map. Investigate conflicting destinations for the same intent and locale. Related vocabulary can legitimately appear on several pages.

## Rich results

- Describe only the visible, relevant entities. Verify names, URLs, prices, dates and relationships. Use stable IDs for shared entities. A JSON-LD graph or several scripts can express the same facts.
- Validate syntax and vocabulary in [Schema.org Validator](https://validator.schema.org/) and supported Google features with the [Rich Results Test](https://search.google.com/test/rich-results). Valid markup does not guarantee display.
- Google [retired the sitelinks search box](https://developers.google.com/search/blog/2024/10/sitelinks-search-box) and [FAQ rich results](https://developers.google.com/search/updates). Keep site search, OpenSearch descriptors and FAQs only where they serve real users or another documented consumer.

## Ownership

- This guide owns keyword research, competitor analysis, page mapping, readability checks, internal links, technical audits, social metadata, structured data and search reporting.
- Coordinate with [content](../23-content-seo/SKILL.md), [design](../10-experience-and-design-system/SKILL.md) and [deployment](../08-deploy-and-runtime-verification/SKILL.md). Reuse verified shared SEO helpers and keep route facts and editorial approvals in the consumer.
