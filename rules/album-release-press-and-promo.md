---
name: album-release-press-and-promo
description: Use when preparing or promoting a music release, album, EP or single. Prepare a sourced 3000-word+ press article and 15+ promotion ideas. Keep drafts private. Publish only authorized pages after the embargo lifts. Obtain separate approval for outbound messages.
priority: 3
pack: "core"
triggers:
  - "publish a new album or release"
  - "write a release announcement or press release"
  - "promote this album or drop"
---

# Album / Release Press-Release + Promotion Standard

For each new album, EP, single or comparable drop, prepare the 3000-word+ press article and 15+ promotion ideas as part of release work.

## Check release scope

- Check the catalog for a new release and an existing article before generating. Match the artist, edition, embargo, rights and release status.
- Ship authorized on-site surfaces alongside the release. Keep embargoed material private and identify missing evidence or publication authority.
- A request to draft copy alone authorizes preparation only. Separate distribution, public site changes and external communications.

- In a signed-out session, verify that private preview URLs and assets reveal no restricted content. A noindex tag alone cannot protect a draft.
- Check that draft titles, excerpts and URLs stay out of public builds, sitemaps, feeds, search indexes and social cards.

## The press-release article

- Write at least 3000 words of sourced editorial prose. Cover the lead, sound, track sequence, themes, influences, production and listening options.
- Review every track against the approved catalog, lyrics and source material. Use cleared excerpts only, otherwise paraphrase verified themes.
- Use the artist’s voice and verified credits. For bz.rocks retain the established gospel framing. Respect editorial restrictions and attribution.

- Obtain approval for attributed statements. Omit unsupported quotations and invented testimonials.
- Distinguish the internal [working backwards brief](working-backwards.md) from a public release. Never publish imagined customer feedback.
- If evidence is thin, document gaps and complete research before publication. Never pad the piece to reach the length target.

## Publish

- Match the visible headline, byline and dates to the article metadata. Use the article’s first publication time for `datePublished`, independent of the music release date.
- Compare the social card title, canonical URL, image and image description with the approved page. Check the public image without a session after launch.

- Verify content rendering and server metadata. For bz.rocks check both `CONTENT_PAGES` and `CONTENT_PAGES_SEO` against the current source.
- Check direct navigation, index navigation, canonical URL, visible text and real HTTP status. A missing slug should produce a genuine 404.

## The 15+ promotion playbook

1. Publish the approved long-form article.
2. Choose Article, BlogPosting or NewsArticle to match the page. Use actual publication and update times.
3. Register the route and its server-rendered metadata.
4. Verify a 1200×630 branded social preview and readable alternative text.

5. Include the public canonical URL in the generated sitemap. Set lastmod to the last significant page change when known.
6. Update existing public `llms.txt` indexes where appropriate. Never guarantee citations or discovery.
7. Validate the feed entry with a stable identifier.
8. Link the press hub and approved track sheets.
9. Verify the blog index card and release ordering.
10. Feature the drop on the homepage or player.

11. Link album, article and track pages. Use MusicAlbum and MusicRecording only for matching entities.
12. Check any existing caption generator against verified facts and restricted data.
13. Generate shareable track cards from cleared material.
14. Verify each direct streaming destination before labeling it live. Label search links explicitly.

15. Prepare channel-specific social copy under the approved press directory.
16. Prepare newsletter subject, body and links. Confirm audience, consent, sender and explicit send authority before distribution.

## Automate preparation and verification

- Document the project generator and registration points. Keep drafts out of public builds. Verify repeated runs preserve edits and avoid duplicate entries.
- Record delivered URLs, failed checks and pending approvals. Keep drafts separate from sent messages.
