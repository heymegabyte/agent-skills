---
last_reviewed: 2026-12-21
superseded_by: null
name: "timeline-authenticity"
priority: 3
pack: "website-build"
triggers:
  - "timeline"
  - "history"
  - "founder"
paths:
  - "org:website_build"
---

# Timeline Photo Authenticity

Verify that each historical photograph depicts the claimed place, people and period before publishing it.

## Mandate

- Historical timelines (about/history/founder pages, museum-style scroll narratives, year-by-year scrolls, "Our Story" components) MUST use real, primary-sourced photographs for every entry that gets imagery.
- NEVER AI-generated, symbolic, or "evocative" stand-in images on a historical timeline.

## Allowed sources (priority order)

1. **Wikimedia Commons** — Public Domain, CC0, CC-BY, CC-BY-SA
2. **Government / institutional archives** — Library of Congress, National Archives, NPGallery (NRHP), Smithsonian Open Access, state historical societies (NJ Historical Society, NYPL Digital Collections)
3. **The institution's own archives** — parish records, in-repo `/public/images/blog/` Squarespace mirrors of real past events
4. **Verified press wire / news photo** — publisher permission documented in `_credits.json`
5. **Official portrait pages on the subject's Wikipedia article** — trace back to Wikimedia Commons file page and capture author + license + URL

Check the original item record and [rights statement](https://www.loc.gov/legal/understanding-copyright/) before reuse. A local copy, public listing or government host alone cannot establish permission. Store a permitted copy and link to the item page.

## Banned sources

- DALL·E / GPT Image / Midjourney / Ideogram / Stable Diffusion / any AI image generator
- Generic stock photography (Unsplash, Pexels, Adobe Stock) representing historical events
- "Symbolic" or "evocative" imagery — a 2024 candle photo next to an 1828 cornerstone is a lie of composition
- Colorized period photos without provenance

## Research cadence

Run ≥3 web searches per timeline entry before giving up. If none surface a real photo, the entry gets NO photo. A blank entry beats a faked one.

Probe order:

1. Wikipedia article on the named person/event
2. Wikimedia Commons category for the institution
3. Library of Congress newspaper collections for the applicable years
4. Newark Public Library Charles F. Cummings NJ Information Center (or local equivalent)
5. Diocesan / archdiocesan archives
6. Academic catalogs for archive references. Engravings cannot serve as photographs
7. Contemporary book scans on Internet Archive (1909 parish histories, 1872 Newark histories)

## Required metadata per photo

- `image` — URL
- `imageAlt` — factual description of what's in the frame, never inventing details not visible
- `imageCredit` — `author name · source institution · license name · year`

In `_credits.json` record the stable source page, item identifier, creator, capture date or documented range, license and version, license URL, modifications and review decision. Keep private releases out of published data.

## Confidence labeling

- Verify the subject, place and date. Use the catalog’s stated uncertainty. Distinguish capture, publication and digitization dates.
- A confirmed portrait may illustrate a biography. Caption its actual date and context. Never present it as evidence of an event it does not show.
- Replace uncertain, unrelated or rights-unclear images with year cards. Alt text cannot cure a misleading juxtaposition.

## Build gate

- Run `node 15-site-generation/validate-photo-authenticity.mjs <build-dir>` for supported identity pages. Verify actual coverage before treating it as timeline evidence.
- Require a consumer timeline check for every rendered entry, including translated and lazy-loaded images. Block missing credits, prohibited imagery, broken references and unapproved reuse.
- Check source records manually against the image. A credit entry cannot override the ban on synthetic or stock substitutes.

## Visual hierarchy

- **Real photo found** — 4:3 figure with caption + credit + license + outbound link to source page
- **No real photo** — typographic year-card: year badge + title + body. No decorative gray box, no placeholder silhouette, no generic icon.

## Apply across

- `/about` history scroll
- `/founder` tribute page
- `/heritage` or `/our-story` route
- `/timeline` standalone
- Any blog post titled "On this day…" or "Looking back…"
- Any year-by-year financial trend graphic showing historical photography alongside numbers
- Any annual-report retrospective spread
