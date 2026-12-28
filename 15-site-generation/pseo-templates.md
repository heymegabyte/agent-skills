---
skill: pseo-templates
version: 2.0.0
tags: [seo, pseo, programmatic-seo, content-templates, structured-data]
cross-links: [i18n-by-demographics, page-set-expansion, dynamic-sitemap-from-d1]
---

# Publish useful pages from structured data

## Decide which combinations deserve pages

- Start with a specific task, audience and verified evidence unique to this combination. Keep an example of the decision the user can make here. Reject doorway pages and scaled variations that merely substitute keywords.
- Compare the nearest sibling and an actual alternative. If the answer is identical, consolidate and point links to the appropriate canonical page. Supply a direct inbound link from a relevant hub.
- Write the visible heading and title from the supported benefit. Apply project editorial requirements for long-form articles separately. Word count alone cannot establish quality.
- Require a dated source for changing facts. Record who verified each claim, the source URL and the review date. Keep uncertain pages in draft. Check media rights, accessibility and performance.
- Match structured data to visible facts. Use one canonical URL per page, meaningful navigation and an accurate breadcrumb hierarchy. Test each supported search feature separately. Schema vocabulary alone cannot promise a search result.

## Local service

- Lead with whether the provider actually serves the location. Document geographic boundaries, local constraints, contact options and the next step. Confirm hours, availability, fees and credentials before mentioning them.
- Show relevant local examples with permission. Link the service hub and useful adjacent locations. Avoid a separate page for each neighborhood without distinct evidence.
- Describe the real `Service`, provider and `areaServed`. Use `LocalBusiness` for an actual business location with verified details. A service area does not establish a branch address.

## Integration workflow

- Start with the user outcome. Name tested product versions and plans, prerequisites, supported permissions, the trigger and the resulting action.
- Walk through exact UI labels with synthetic data, a readable flow diagram, expected output, common failure and recovery. Verify limits, cost and setup time against current evidence.
- Link the integration hub, relevant reference and plan details. Use `HowTo` only for visible instructions with genuine steps. Provide the complete workflow on the page regardless of search presentation.

## Competitive comparison

- Disclose the publisher's relationship to each product. Define evaluation criteria and test equivalent plans on the same tasks. Distinguish measured results, provider statements and untested capabilities.
- Use a table with labeled headers. Explain meaningful tradeoffs, migration steps and losses. Date pricing and document seat count, currency, billing cycle, extras and assumptions.
- Recommend by use case and allow an inconclusive result. Link both products' supporting evidence. For editorial `Article` data, match the actual headline, author and significant revision dates.

## Alternatives

- Explain the problem that motivates switching, how candidates were selected and the evaluation period. Attribute permitted excerpts and keep anecdotal feedback separate from measured prevalence.
- Apply identical criteria to the publisher's offering and competitors. Let the evidence determine order. State when staying with the current tool is a better outcome.
- Reflect the visible ordering in `ItemList` and `ListItem` positions. Verify destination links, comparison pages and migration guidance. Answer genuine questions without promising FAQ visibility.

## Template library

- Provide a working preview, exact included assets, compatibility, restrictions, cost and a tested path to apply or download the item. Check the signed-out and signed-in journeys where applicable.
- Give a concrete customization sequence, an accessible example result and relevant category and sibling links. Use attributed customer statements only with permission.
- Use `CreativeWork` for the actual work. Publish creator and license details only after verifying ownership and the precise applicable terms.

## Pricing and calculator

- Date the price sheet. Document units, included usage, add-ons, regional availability, tax treatment, discounts and billing frequency. Distinguish a monthly equivalent from the amount actually invoiced.
- Validate seats, usage and plan inputs. Calculate with exact supported currency precision. Exercise zero usage, tier boundaries, overages, annual billing and unavailable plans. Compare with approved quotes.
- Label savings estimates as assumptions. If using weekly hours saved, multiply by the hourly rate and applicable weeks before subtracting annual costs. Show the formula and sources.
- Link plan features and billing terms. Use `SoftwareApplication` and `Offer` only when applicable, with current visible price and currency. Do not invent reviews, ratings, popularity or guarantees.

## D1 page identity

Use this schema for a new table. Migrate existing rows separately. Resolve duplicate paths and validate retained redirects before swapping tables. The example uses one canonical origin and locale with lowercase ASCII slugs.

```sql
CREATE TABLE pseo_pages (
  type TEXT NOT NULL CHECK (type IN ('local','integration','competitive','alternative','template','pricing')),
  slug TEXT NOT NULL CHECK (length(slug) BETWEEN 1 AND 120 AND slug NOT GLOB '*[^a-z0-9-]*'
    AND slug NOT LIKE '-%' AND slug NOT LIKE '%-' AND slug NOT LIKE '%--%'),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  h1 TEXT NOT NULL CHECK (length(trim(h1)) > 0),
  variables TEXT NOT NULL CHECK (CASE WHEN json_valid(variables) THEN json_type(variables) = 'object' ELSE 0 END),
  content_hash TEXT,
  content_modified INTEGER CHECK (content_modified IS NULL OR content_modified >= 0),
  last_generated_at INTEGER CHECK (last_generated_at IS NULL OR last_generated_at >= 0),
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0,1)),
  CHECK (published = 0 OR (content_modified IS NOT NULL AND length(trim(coalesce(content_hash,''))) > 0)),
  PRIMARY KEY (type,slug)
) STRICT;
```

- Validate all variables against a separate Zod schema per family on write and before rendering. The SQL check enforces an object only. Store timestamps as Unix seconds.
- For multiple tenants or locales include their identity in the key, query, public URL mapping and any cache key. Maintain reciprocal localized URLs for real translations.

## Public lookup

Use the shared flag evaluator on each request. Reserve `pseo_enabled` with `enabled=0`, `rollout_percent=0` and `stage='experimental'`. Use the existing [flag policy](../rules/feature-flags.md) for promotion and emergency stops.

```js
const families = new Set(['local','integration','competitive','alternative','template','pricing']);

export async function loadPage(db, enabled, type, slug) {
  if (enabled !== true || !families.has(type) || typeof slug !== 'string' ||
      slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const row = await db.withSession('first-primary').prepare(
    'SELECT type,slug,title,h1,variables,content_hash,content_modified FROM pseo_pages ' +
    'WHERE type = ? AND slug = ? AND published = 1'
  ).bind(type,slug).first();
  if (!row) return null;
  return { ...row, variables: JSON.parse(row.variables) };
}
```

- Mount the Hono handler on a reserved prefix such as `/guides/:type/:slug`. Pass the evaluated boolean and both parameters. For null return a true 404 with `Cache-Control: no-store`. Treat database failures as unavailable and report them.
- Validate the returned variables and render through the shared React page and head components. Use a separate authorized preview route for drafts. Bypass shared response caching for this example, including edge and static asset rules.
- An optional rendered fragment cache must follow the current publication lookup. Bind the entry to all content and rendering inputs. Eventually consistent KV cannot decide whether a page is still public.

## Release and withdrawal

- Hash verified inputs, template revision and dependencies deterministically. Skip unchanged rendering while still applying withdrawals, flag changes and review expiry. Keep build time separate from the last significant change.
- Verify the full planned inventory and each page's unique purpose before promotion. Check actual navigation, claims, pricing and metadata. Test wrong types, shared slugs, unknown pages and a disabled flag.
- Include only public, indexable canonical pages in the [release sitemap](../05-architecture-and-stack/dynamic-sitemap-from-d1.md). Remove withdrawn links, update the sitemap and purge affected outputs. Verify the prior URL on the running release.
- Monitor source changes and stale data. Route proposed updates through review. Follow [page planning](page-set-expansion.md) for inventory checks and [locale planning](../rules/i18n-by-demographics.md) for supported markets.
