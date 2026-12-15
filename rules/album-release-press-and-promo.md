---
name: album-release-press-and-promo
description: Every new music album/EP/single/release auto-ships a 3000-word+ GROUNDED press-release blog article (working-backwards structure, track-by-track from real lyrics/wisdom, zero fabricated testimonials, dual-registered, crawlable NewsArticle JSON-LD, OG card) PLUS a 15+ idea on-site promotion playbook — same turn the release goes live, no prompt required. Use on any album/music/content release, drop, launch, or press-release/announcement task.
priority: 3
pack: "core"
triggers:
  - "publish a new album or release"
  - "write a release announcement or press release"
  - "promote this album or drop"
---

# Album / Release Press-Release + Promotion Standard

Every NEW music album, EP, single, or comparable content "drop" automatically ships a **3000-word+
press-release blog article** AND a **15+ idea promotion playbook executed on-site** — same turn the
release goes live, with NO prompt required. Publishing a release without its long-form press piece +
promo surfaces is an incomplete release. (Brian directive, bz.rocks 2026-12-14: "come up with a 3000
word+ press release blog article for each new album … make it work even without this instruction.")

Cross-links: `[[working-backwards]]` · `[[copy-writing]]` · `[[first-time-excellence]]` ·
`[[predictive-completeness]]` · `[[feature-expansion-mandate]]` · `[[interconnectedness]]` ·
`[[quality-metrics]]` · `[[auto-integrate-recs]]` · `[[verify-against-source-of-truth]]`.

## Auto-fire trigger

- A new album/EP/single is added to the catalog (new `ALBUMS`/release entry) → the release is NOT done
  until its press release + promo surfaces ship. Treat it like `[[logo-generation]]`: a missing press
  release auto-fires the generator the same turn, no instruction needed.
- The literal "publish the album" ask is the FLOOR; the press release + promo is the predicted arc
  (`[[predictive-completeness]]`). A re-prompt asking for a press release = a pass-1 miss.

## The press-release article (3000-word+, GROUNDED, working-backwards)

- **Length floor: 3000 words** of real editorial prose (track-by-track is what gets you there honestly —
  a 12–14 track album yields ~100 words/track + framing). Never pad with filler to hit the count.
- **Structure (`[[working-backwards]]` press-release form):** FOR IMMEDIATE RELEASE dateline + lead →
  one-line pitch → the sound (genres/arc) → track-by-track walk (every track, 2–4 sentences) → the
  thesis/argument → wisdom/sources spine → how it's made → artist quote → about → listen/press/booking
  CTA with cross-links.
- **GROUNDED, zero fabrication (`[[verify-against-source-of-truth]]`, `[[copy-writing]]` fabricated-people
  gate):** every track paragraph cites the track's REAL vibe + REAL wisdom/source (scripture, cited author,
  Greene law) + a REAL lyric line. Pull real data from the catalog before writing (dump vibe/wisdom/lyrics).
  The ONLY quotes allowed are (a) the artist's own words and (b) real cited sources/lyrics — NEVER an
  invented third-party testimonial.
- **Voice:** the project's established voice (bz.rocks = hustle-gospel, "hard but holy", zero drug talk).
  No slop words (`[[copy-writing]]`). Pull-quotes from real lyrics/sources only.

## Publish (dual-registered, crawlable, same turn)

- **Dual-register** every release blog post: the content-page entry (render + SEO fields) AND the
  SSR SEO entry (so the worker doesn't soft-404 it). Missing either = the route breaks (bz.rocks:
  `src/content-pages.ts` CONTENT_PAGES + `src/track-meta.ts` CONTENT_PAGES_SEO).
- **NewsArticle JSON-LD** (SSR, crawlable) on the press post — headline, `datePublished` = the real
  release date (never fabricated), author (MusicGroup), publisher, image, `mainEntityOfPage`,
  `articleSection: 'Music'`. Google-News / rich-results + GEO eligibility.
- **Album page JSON-LD** = `MusicAlbum` + per-track `MusicRecording` + `BreadcrumbList` (already standard
  on album routes — verify it covers the new album).
- Build gate (`links:validate` / soft-404 doctrine) must pass — every cross-link resolves.

## The 15+ promotion playbook (execute the on-site ones; stage the external ones)

On-site, BUILD these for each release (most already exist as infra — verify coverage, don't rebuild):

1. 3000-word press-release blog post (above).
2. `NewsArticle` JSON-LD on the post + `MusicAlbum`/`MusicRecording` JSON-LD on the album page.
3. Dual-registration + soft-404-safe route.
4. 1200×630 branded OG + Twitter `summary_large_image` card (per `[[logo-generation]]`/OG pipeline).
5. `sitemap.xml` entry (lastmod = release date) — via the generator, not hand-maintained.
6. `llms.txt` / `llms-full.txt` entry (GEO — AI engines cite the drop).
7. RSS/JSON feed item (`/feed.xml`) — press + fans subscribe to "new drops".
8. `/press` hub cross-link (one URL for journalists) + per-track press one-pagers.
9. Blog-index "new release" card (newest-first).
10. Homepage / now-playing feature of the drop.
11. Internal cross-linking between sibling releases + album ↔ press post ↔ tracks (`[[interconnectedness]]`).
12. AI share-caption endpoint coverage (per-album + per-track) if the project has one.
13. Per-track shareable lyric/wisdom quote cards (the cited sources make strong shareables).
14. "Listen on" direct-link row — add verified direct platform URLs once distribution is live (honest:
    search chips until the album actually resolves on each platform; never fabricate a link).
15. A committed, ready-to-post **social copy pack** (X/IG/threads) per album under `docs/press/<album>/`.
16. A committed **newsletter/campaign draft** (subject + body) per album — ready to send.

- **External SENDS are gated** (`[[autonomous-engineering]]` approval-required = real mass outreach):
  draft + commit the social/newsletter copy as files, surface in `Recs:`/`Next:`, but do NOT auto-post
  to social or blast email without verified creds + authorization. Everything ON-SITE ships autonomously.

## Make it automatic (so it works without the instruction)

- **In-repo generator**: ship a `scripts/gen-album-press-release.*` that reads the album + track data and
  scaffolds the grounded long-form entry + dual-registration + promo files — so a future "publish album X"
  auto-produces the press release. Reference impl: bz.rocks `scripts/gen-album-press-release.mjs`.
- **Project CLAUDE.md**: add a "Where to make changes" row pointing new-release work at the generator +
  this standard, so the repo itself teaches the next session.

## Anti-patterns

- Publishing an album with only a 1–2 paragraph "release note" (under-delivery — the drop deserves 3000+).
- Fabricated journalist/fan testimonials, invented lyrics, or a wrong/made-up `datePublished`.
- A press post that soft-404s (registered on only one of the two surfaces) or whose cross-links break.
- Treating the promo as a `Recs:` list instead of building the on-site surfaces the same turn.
- Padding to 3000 words with filler instead of an honest track-by-track walk.
