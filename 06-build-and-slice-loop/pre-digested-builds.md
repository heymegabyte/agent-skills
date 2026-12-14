---
name: "pre-digested-builds"
description: "Research→profile→build architecture — pre-digest ALL context before expensive AI builder runs"
updated: "2026-04-24"
---

# Pre-Digested Build Architecture

Collect evidence before implementation. Record retrieval dates and unresolved questions so the builder can recheck stale or incomplete inputs.

## Architecture: 4 Pre-Build Phases

### Phase 1: Research (~30s, parallel)

- Extract claims from approved sources and compare them with current business listings
- Returns structured JSON — type, services, hours, contact, reviews, geo
- Run both in parallel — profile doesn't depend on Places

### Phase 2: Enrich (~45s, 5 parallel)

- Brand identity (colors, fonts, personality)
- Selling points (3 USPs, hero slogans)
- Social presence
- Website scrape (homepage + 5 key pages)
- Logo discovery (Logo.dev, Brandfetch)

Each runs independently with profile as input.

### Phase 3: Media (~60s, 5 parallel)

- Discover images (5 APIs — Pexels, Pixabay, Google CSE, Foursquare, Yelp)
- Generate logo (GPT Image 2 if none found)
- Generate section images
- Discover videos (YouTube, Pexels)
- Move user uploads

Store all media in object storage, return metadata only.

### Phase 4: Profile Images

- Inventory approved assets, dimensions, usage rights and source URLs. Keep unreviewed images distinct from rejected ones.
- Follow [image profiling](../12-media-orchestration/image-profiling.md) to rank relevance and quality. Check the top five eligible hero candidates against the rendered layout and crop.
- Draft alternative text for each proposed placement. Revisit it after surrounding copy and link behavior are known.

## Context Files (what builder receives)

- `_research.json` — confidence-weighted business data (~50KB)
- `_image_profiles.json` — every image profiled with scores + placements (~100KB)
- `_scraped_content.json` — original website pages: text, headings, images (~200KB)
- `_videos.json` — YouTube/Pexels embed URLs (~5KB)
- `_places.json` — Google Places hours, reviews, photos, rating (~20KB)
- `_assets.json` — all object storage URLs for media assets (~10KB)

Validate each file against its contract and link records by stable identifiers. Preserve unavailable fields as unknown.

## Builder Prompt Philosophy

- Use verified claims and approved assets. Resolve contradictory facts before publication.
- Inspect each proposed placement on mobile and desktop. Choose [alt text by function](https://www.w3.org/WAI/tutorials/images/decision-tree/) and use empty alt text for purely decorative images.
- Compare brand colors and typography with the original assets and computed styles. Follow the [release inspection loop](../07-quality-and-verification/visual-inspection-loop.md).

## Cost Savings

- Compare equivalent builds using observed runtime, query volumes and actual billed usage. Record unresolved costs as unknown.
- Check [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) and account allocation before batch profiling. Keep internal subscription review separate from product inference.

## Logic Distribution

- Generic methodology (this skill, image-profiling, heartbeat-polling) → public skills repo
- Business-specific prompts (image profiling system prompt, builder instructions, CLAUDE.md template) → private project `prompts/`
- Implementation code (workflow orchestration, API wiring) → private project `src/`
