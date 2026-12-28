---
name: 'Blog and Content Engine'
version: "3.0.0"
updated: "2026-12-21"
description: "Build the shared publishing flow with verified editorial briefs, accessible articles, RSS, categories and structured data."
---

# Blog and Content Engine

## Editorial contract

- Load [blog publishing](../skills/blog-publishing/SKILL.md) and its editorial references. Confirm the shared blog package export against the installed workspace manifest before importing.
- For generated articles use a live or valid cached DataForSEO v3 brief with `isFixture: false` and at least 2,000 substantive editorial words. Exclude boilerplate, code, captions, table cells and bibliography.
- Plan approximately 12 substantive visual placements, typically 8–12 approved custom images plus charts, comparisons or captures. Connect each `CitationNode` to a `SourceVersion` and `EvidenceReference` in the bibliography.
- Run the 12-point `runQualityAndReleaseGate` before claiming a configured 09:00, 14:00 or 19:00 America/New_York slot. Preserve authorization and compute daylight-saving offsets for each date.

## Architecture and storage

- Serve `/blog` in pages of ten, `/blog/:slug`, `/blog/category/:category` and `/blog/rss.xml` from one tenant-scoped published revision. Use stable publication time and ID ordering.
- Import Markdown frontmatter and content into the validated article format. Check title, slug, description, category, author, dates and image rights. Reject slug collisions and raw executable markup.
- For D1 editing use parameterized statements, immutable revisions and a conditional change of the publication pointer. Recheck caches, feed and sitemap after withdrawal or rollback.

## Search and seed posts

- Draft three to five distinct pieces from the approved research slate. Cover a real tutorial, comparison, guide, decision or recurring question. Verify claims before release.
- Use descriptive titles, headings, summaries, short slugs and long-tail phrases where natural. Choose alt text for the image’s purpose. Follow [people-first guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Treat word count and publishing cadence as local quality controls. Never promise rankings or publish filler to fill a slot.

## Post template and reading time

- Render the shared React article on the server through Hono. Keep one H1, byline, dates, visible sources, related published articles and canonical sharing links.
- Treat article fields as untrusted. Escape text in context, validate link schemes and render only approved blocks. Keep previews private and out of public caches.
- Estimate minutes from visible prose at a calibrated local reading rate. Round up for nonempty prose, omit empty estimates and use language-appropriate segmentation.

## RSS feed

- Serialize [RSS 2.0](https://www.rssboard.org/rss-specification) with an XML library. Supply channel title, absolute link and description. Emit article title, summary, canonical link, stable GUID and valid publication date.
- Use `application/rss+xml; charset=utf-8` and verify the parsed feed with ampersands, non-ASCII text, empty archives and withdrawn articles. Prevent duplicate GUIDs and draft leaks.

## Structured data and verification

- Build [BlogPosting](https://developers.google.com/search/docs/appearance/structured-data/article) from visible article facts. Include headline, author, approved images and accurate ISO publication and modification dates with offsets.
- Use the shared safe JSON-LD serializer. Test literal closing script tags in input, canonical redirects, pagination, citation navigation and rendered HTML with JavaScript disabled.
