---
last_reviewed: 2026-11-09
superseded_by: null
name: "content-linking"
priority: 2
pack: "content"
triggers:
  - "link plan"
  - "internal linking"
  - "content refresh"
  - "blog article"
  - "documentation page"
  - "comparison page"
paths:
  - "org:website_build"
---

# Content linking

Every eligible visible mention of another registered ecosystem product shall link to its verified, context-appropriate destination. This means every mention, not only the first; improve repetitive prose instead of suppressing required links.

## Authoring lifecycle

- **Research** — load `config/product-url-registry.json`; verify unknown destinations; plan ecosystem, evidence, prerequisite, internal, media-context, and next-step links with a purpose for each.
- **Draft** — link every eligible mention in prose, lists, tables, captions, callouts, and headings where valid. Put evidence beside its claim and use direct canonical HTTPS destinations.
- **Review** — run `node bin/content-link-audit.mjs audit <changed-content...>` and review destination intent, anchors, ownership disclosures, access constraints, incoming links, and exceptions.
- **Publish** — unresolved products, unlinked eligible mentions, invalid markup, missing internal routes/fragments, or a discoverable page without a suitable incoming link block release.
- **Refresh** — rerun the audit; repair broken/migrated links, stale evidence, orphan pages, weak journeys, and older pages that should introduce new content.

## Required behavior

- Match overview, documentation, pricing, demo, repository, template, download, language, and version destinations to reader intent. Never invent a deep link.
- Explain why a sibling product helps. Disclose common ownership when a comparison or recommendation could imply independence.
- Link original research, official documentation, datasets, useful tools, examples, prerequisites, definitions, multimedia sources, credits, and practical next steps when they improve the reader's task.
- Connect topic hubs and related articles precisely. New discoverable pages need a crawlable incoming link from a relevant page; a sitemap is insufficient.
- Use meaningful anchors, stable heading IDs, useful tables of contents, breadcrumbs, archives, pagination, and normal `<a href>` navigation.
- Default to same-tab navigation. New tabs require a concrete reason, a communicated behavior, and opener protection.
- Use `sponsored`, `ugc`, and `nofollow` only for their actual relationships. Do not blanket-qualify ordinary editorial links.
- Optimize usefulness, not link counts. Never create irrelevant cross-promotion, forced keywords, reciprocal networks, or campaign-tagged internal URLs.
- Use shared Theme.Tools components for product references, citations, related reading, breadcrumbs, and calls to action when available; keep reusable implementation in the canonical package.
- Record analytics as bounded source, destination, placement, and purpose metadata without delaying navigation or putting tracking parameters on internal URLs.

## Eligibility and exceptions

- Do not insert links in code, URL literals, frontmatter/metadata, alt attributes, existing anchors, machine-readable fields, or exact quoted text. Put a reference beside a quote when useful.
- Do not link the product hosting the current page back to itself without reader value. Avoid nested anchors in cards and heading permalinks.
- Ambiguous aliases require context. Unknown, retired, unverified, or unusable destinations produce an unresolved blocking item unless a verified replacement or historical destination applies.
- Exceptions live in the content repository's `.link-exceptions.json` with file, product or text, reason, owner, and optional expiry. A technical exception never creates a first-mention-only rule.

## Enforcement

- `node bin/content-link-audit.mjs validate-registry` validates stable IDs, aliases, lifecycle, canonical/deep URLs, migrations, verification dates, and collisions.
- `node bin/content-link-audit.mjs audit <paths...>` performs deterministic changed-content checks. `fix` adds links only for unambiguous active aliases and is idempotent.
- External checks run separately with `node bin/content-link-audit.mjs check-external`; use bounded concurrency, cached results, retries, and GET fallback when HEAD is unsupported. HTTP success alone does not prove relevance.
- Review reports shall list destinations and purposes, unlinked mentions, exceptions, broken links/fragments, unresolved entities, and missing incoming links. Keep diagnostics outside public content.

Full requirements, templates, review rubric, analytics contract, and official references: `reference/content-linking.md`.

Every publish pass ends with zero unlinked eligible ecosystem mentions or an explicit valid exception; unresolved destinations remain blocking.
