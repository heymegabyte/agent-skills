# AI search and discoverability

Help readers and search services find accurate public answers. Track access, indexing, citations, referrals and completed user tasks separately. None establishes all the others.

## Crawler policy

Before editing robots.txt, inventory the current origin, paths, publisher permissions and explicit user-agent rules. Decide separately whether to permit search crawling, model development and user-requested retrieval. Keep existing exclusions when adding a specific group. A specific group can take precedence over the wildcard group.

| Service | Search and retrieval | Other uses |
| --- | --- | --- |
| [OpenAI](https://developers.openai.com/api/docs/bots) | OAI-SearchBot supports search. ChatGPT-User handles some user-initiated visits where robots rules may not apply. | GPTBot controls a separate model-development crawl. |
| [Google](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) | Googlebot covers Google Search. Apply the documented indexing and preview controls for Search. | Google-Extended is a separate robots control token for specified Gemini uses. It has no distinct HTTP user-agent string. |
| [Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) | PerplexityBot handles search crawling. Perplexity-User supports individual user requests. | Perplexity-User generally ignores robots.txt for user-initiated fetches. Enforce private access on the server. |
| [Common Crawl](https://commoncrawl.org/ccbot) | CCBot collects content for a shared web corpus. | Treat corpus access as a separate publisher decision. |

### Anthropic controls

Follow [Anthropic’s crawler documentation](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler). Claude-SearchBot improves search results, Claude-User retrieves pages for users and ClaudeBot collects material that can support model training. Record the decision for each.

### Traffic evidence

- Use a defined time period, origin and verified bot classification. Separate successful article requests, errors and denied requests. Compare local traffic with [Cloudflare Radar](https://radar.cloudflare.com/ai-insights) only where definitions and denominators match.
- Review unfamiliar agents such as Bytespider against current publisher policy and reliable identification. A user-agent string alone cannot establish identity. Keep private data behind access controls.
- Check the deployed robots.txt response and representative allowed and excluded paths with the applicable [matching rules](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec). Repeat after CDN, routing or provider-policy changes.

- Verify public pages marked `noindex` can be crawled so the directive can be read. Require authentication for restricted pages regardless of crawling policy.

## What crawlers can retrieve

- Inspect the initial HTTP response, rendered page and canonical target. Ensure the title, primary answer, supporting evidence and links are available without hovering, scrolling through an infinite feed or signing in to a public article.
- Use crawlable links, semantic headings and visible text for essential facts. Keep structured data consistent with that text. Avoid assumptions about whether a particular assistant runs scripts or reads every JSON-LD field.
- Follow [Google’s AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). Review indexability, snippet settings and useful content. No dedicated AI markup is required for Google Search.

## Page structure for useful answers

1. Write a concise H1 and answer the actual question first. Try an opening under 40 words when the explanation remains accurate.
2. Use descriptive headings. A 40–60 word summary can introduce a complex section. Expand with original evidence, examples and limits rather than repeating the same formula.
3. Link claims to inspected sources. Name the author or responsible organization and show the date of meaningful revisions.
4. Describe real page entities using supported properties. Connect related pages through relevant links. A single graph and several scripts are both valid ways to organize accurate JSON-LD.
5. Track a dated sample of questions, language, region, provider, cited URLs and outcomes. Use [Bing AI Performance](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview) where available. A citation count alone cannot establish placement, trust or referral visits.

## Frequently asked questions

Keep real questions and complete answers visible to readers. [Google retired FAQ rich results](https://developers.google.com/search/updates) in 2026. Do not require FAQPage markup, a fixed number of answers or a promised AI citation rate.

For a documented consumer of [FAQPage](https://schema.org/FAQPage), generate markup from the same published content. For example, the visible question “Where can I see my invoices?” with the answer “Open Billing and select Invoices.” could be represented as follows if that path exists.

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [{
    "@type": "Question",
    "name": "Where can I see my invoices?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Open Billing and select Invoices."
    }
  }]
}
```

## llms.txt

- Treat [llms.txt](https://llmstxt.org/) as a proposed documentation index. Ship it when the project or a consuming tool needs it. Preserve ordinary navigation, robots directives and XML sitemaps.
- Link canonical public documents and omit private, stale or restricted content. If producing llms-full.txt, check redistribution rights, size and parity. Rebuild and test links alongside the source documents.

## Experience, expertise, authority and trust

- Explain who created the work, how it was produced and why it is useful. [Google’s people-first guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) treats these as quality considerations. Do not report an invented E-E-A-T score.
- Use a real byline, relevant credentials and first-hand evidence. Provide a responsible publisher and contact path. Link verified profiles through sameAs only where appropriate. Do not invent employment or education.
- Show [publication and modification dates](https://developers.google.com/search/docs/appearance/structured-data/article) accurately. A rebuild alone does not justify refreshing the displayed date. Explain material corrections.

## Quantitative claims

Apply [the citation policy](../rules/citations.md). Check quantities, prices, comparisons and time claims for source, period, unit, population and denominator. Use APA author-date references for applicable long-form content, source links for marketing and the [publishing workflow](https://github.com/heymegabyte/agent-skills/blob/main/skills/blog-publishing/SKILL.md) for blog citations. A pattern scan can flag a number but cannot verify its meaning.

## Common mistakes and checks

- Compare rendered claims with structured data. Remove unsupported ratings, invisible offers and copied statistics without sources.
- Test canonical links, precise page language, attribution and access conditions on both the original URL and the final destination. Use inLanguage or isAccessibleForFree only where supported and accurate.
- Separate crawler requests from human referrals. Label samples and repeat checks across dates. Record inaccessible or absent reports as unknown.
