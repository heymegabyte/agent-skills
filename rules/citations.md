---
last_reviewed: 2026-12-21
superseded_by: null
name: "citations"
priority: 3
pack: "content"
triggers:
  - "cite"
  - "citation"
  - "apa"
paths:
  - "org:website_build"
---

# Citations & Sources

Require APA 7th inline citations for all quantitative claims on long-form surfaces; marketing surfaces link to `/sources` instead.

## Mandate (tiered by surface)

- **Long-form** (blog posts, research pages, `/about`, `/financials`, `/annual-report`, `/press`) — every %, N, $, ratio, comparison, time-claim, "X% of users" MUST cite source inline `(Author, Year)` + entry in `references` array (APA 7th). Build gate applies.
- **Marketing surfaces** (hero, CTA, landing H1/H2, feature cards, pricing tiles — routes `/`, `/pricing`, `/features`, `/services/*`, `/c/*`, `/products/*`) — quantitative claims must be true but inline APA destroys punch. Link to `/sources` or `/about` instead. Build gate exempts.
- Unsourced numbers in long-form = AI slop = rejected at build.

## Banned phrases (replace w/ cited fact OR delete)

```
studies show, research suggests, most users, industry-leading, trusted by,
proven, widely-recognized, leading provider, cutting-edge research,
recent studies, experts agree, countless, numerous, many, some, often,
typically, generally
```

## Source hierarchy (use highest available)

Use records that directly support the claim. For prices, product behavior and policy, prefer the current authoritative record. Check scope, methods, dates, limitations and corrections.

1. Peer-reviewed (Nature, JAMA, ACM, IEEE)
2. `.gov` / `.edu` (CDC, BLS, NIST, NIH)
3. Primary data (10-K filings, company reports, official APIs)
4. Established industry research (Gartner, Forrester, Pew, Statista)
5. Wikipedia — ONLY to find primary source it cites

## Forbidden sources

- AI-summary articles (LLM cannot cite itself)
- Content farms
- Blog regurgitations
- "According to a study" without naming study
- Social media posts
- Undated sources

## APA 7th — inline

- `(Smith, 2024)`
- `Smith (2024)`
- `(Smith & Lee, 2024)`
- `(Smith et al., 2024)` — 3+ authors
- `(World Health Organization, 2023)` — org author
- `(Smith, 2024, p. 47)` — page-specific

## APA 7th — reference list

Consult [APA reference examples](https://apastyle.apa.org/style-grammar-guidelines/references/examples) for italics and punctuation. Omit a repeated site name when it matches the author. For direct quotations include a locator. The following are format examples only.

- **Journal** — `Smith, J. (2024). Title in sentence case. Journal Name, 12(3), 45-67. https://doi.org/10.xxxx/xxxxx`
- **Web** — `Author, A. (Year, Month Day). Title. Site Name. URL`
- **Org** — `Org Name. (Year). Report title. URL`

## Confidence rule

- Require two independent sources for high confidence (≥0.85). Syndication counts once. Record passage, URL, date, scope, units and calculations. Resolve conflicts before publication. Scores are editorial judgments.
- **Single source** — medium (0.70)
- **Self-cite / anecdote** — low (<0.50, flag in `_brand.json.warnings[]`)

## Build gate (BUILD-BREAKING — long-form only)

- Run `node 15-site-generation/validate-banned-slop.mjs <build-dir>` for numeric signals and `node 15-site-generation/validate-citations.mjs <build-dir>` for page-local references.
- Fail unsourced claims on long-form surfaces, including `/sources`. Check tables, chart labels and translations manually. Marketing exemptions cover inline formatting only.
- Keep `_citations.json` keyed by `refId` with authors and year matching each visible reference. A nearby marker cannot prove factual support.

## Schema.org

- Use [citation](https://schema.org/citation) on supported creative works with source text or a CreativeWork object. Match visible content.
- Use FAQPage only for genuine questions and answers. Never promise rankings, AI mentions or rich results from markup.

## Anthropic Citations API

- Check [citations support](https://platform.claude.com/docs/en/build-with-claude/citations) for the actual model, format and output mode. Verify pricing separately.
- Enable citations per supported document with `citations: {enabled: true}`. Match each location to its original document and inspect the passage.
- Treat missing or incompatible output as unverified. Build APA references from source metadata.

## Render

- Keep author and year visible on long-form pages. Link each citation to a unique local reference with a descriptive accessible name.
- Include hanging indents in the bibliography. On marketing pages link to the supporting source page.

## Citation visual styling

- Keep markers beside values where possible. Prefer baseline alignment and allow wrapping. Prevent clipping at 200% zoom and 320 CSS pixels.
- Use relative font sizes and at least 4.5:1 contrast for normal text against the actual background. Verify keyboard focus.
- Treat pixel alignment as a warning. Correct obscured evidence, broken links and failed contrast before shipping.

## Conf<T> pattern (skill 15)

- Every confidence-tracked field gets `apa_citation: string` + `source_url: string`
- `_citations.json` accompanies `_research.json` w/ full reference list per `refId`

## Idea-engine (skill 14)

- `_evidence.json` accompanies every proposed idea
- Confidence ≥0.8 requires 2+ APA-cited sources
- Unsourced ideas auto-rejected by self-critique filter

## Copy-writing exception

- Brand voice claims ("Sharp. Punchy.") don't need cites — verify objective claims, including endorsements and capabilities
- Hero headlines stay sharp; bibliography lives in body + footer
