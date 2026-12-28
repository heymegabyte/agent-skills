---
name: "Site Search"
version: "3.0.0"
updated: "2026-12-14"
description: "Build site-scoped Cloudflare AI Search, verify current public pages in D1 and expose consistent results through a search dialog, HTTP and MCP."
---

# Site search with Cloudflare AI Search

Use hybrid retrieval for a corpus that benefits from semantic and keyword matches. Keep a measured D1 baseline. Compare [account limits and pricing](https://developers.cloudflare.com/ai-search/platform/limits-pricing/) against actual ingestion, storage and query volume.

## Configure the namespace

Merge this fragment into Wrangler configuration. Regenerate Worker types and bind the publication database as `DB`.

```json
{ "ai_search_namespaces": [{ "binding": "AI_SEARCH", "namespace": "default" }] }
```

- Resolve `{ siteId, instanceId }` from trusted site configuration for each request. Ignore caller-supplied instance and site identifiers.
- Use a shared instance for compatible public sites or dedicate an instance for independent lifecycle and capacity. Keep the same site check in both modes.
- Run `provision` once per new instance. Check existing metadata definitions before reusing one. A dedicated namespace needs its own binding.

## Keep publication authoritative

This D1 table holds only currently approved public pages. Update it transactionally with publication. Remove rows on withdrawal and increment revisions on every change, including republication. Never recycle a revision for the same site and slug.

```sql
CREATE TABLE public_search (
  site_id TEXT NOT NULL,
  slug TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  title TEXT NOT NULL,
  snippet TEXT NOT NULL,
  item_key TEXT GENERATED ALWAYS AS (
    site_id || '/' || slug || '/' || revision || '.txt'
  ) VIRTUAL UNIQUE,
  PRIMARY KEY (site_id, slug)
) STRICT;
```

The sample supports lowercase ASCII single-segment slugs at the site root. Enforce the same constraints in the publication writer. Use the site's canonical route registry for localized paths.

## Index and search

Save as `site-search.mjs`. Supply a published snapshot to the indexing job. Serve requests from a current primary D1 read. The provider supplies ranked keys and the database supplies display text.

```js
export function provision(namespace, id) {
  return namespace.create({
    id,
    index_method: { vector: true, keyword: true },
    fusion_method: 'rrf',
    custom_metadata: [{ field_name: 'site_id', data_type: 'text' }],
  });
}

const segment = value => typeof value === 'string' && /^[a-z0-9-]{1,48}$/.test(value);

export async function indexPage(instance, siteId, page) {
  if (!segment(siteId) || !segment(page.slug) || page.published !== true ||
      !Number.isSafeInteger(page.revision) || page.revision < 1 ||
      typeof page.body !== 'string' || !page.body.trim()) throw Error('Page rejected');
  const key = siteId + '/' + page.slug + '/' + page.revision + '.txt';
  const item = await instance.items.uploadAndPoll(key, page.body, {
    metadata: { site_id: siteId },
  });
  if (item.status !== 'completed' || item.key !== key || !item.id) throw Error('Index incomplete');
  return item;
}

export async function search(env, site, q, limit = 5) {
  if (!segment(site.siteId) || !site.instanceId) throw Error('Site unavailable');
  if (typeof q !== 'string' || !q.trim() || q.length > 200 ||
      !Number.isInteger(limit) || limit < 1 || limit > 10) throw Error('Query rejected');
  const { chunks } = await env.AI_SEARCH.get(site.instanceId).search({
    messages: [{ role: 'user', content: q.trim() }],
    ai_search_options: {
      retrieval: {
        max_num_results: limit * 5,
        filters: { site_id: { $eq: site.siteId } },
      },
    },
  });
  if (!Array.isArray(chunks) || chunks.some(c => typeof c?.item?.key !== 'string')) {
    throw Error('Search unavailable');
  }
  const keys = [...new Set(chunks.map(c => c.item.key))];
  if (!keys.length) return [];
  const { results } = await env.DB.prepare(`
    SELECT '/' || p.slug AS url, p.title, p.snippet
    FROM json_each(?) AS ranked CROSS JOIN public_search AS p
      ON ranked.value = p.item_key
    WHERE p.site_id = ? ORDER BY ranked.key LIMIT ?
  `).bind(JSON.stringify(keys), site.siteId, limit).all();
  return results;
}
```

## Deploy and reconcile

1. After publication, enqueue each changed key and call `indexPage(env.AI_SEARCH.get(site.instanceId), site.siteId, page)` in a durable job. Limit concurrency and store the returned item ID with its revision.
2. Recheck current publication before retrying. Reconcile uncertain uploads by key. Delete obsolete items with `instance.items.delete(itemId)` and track cleanup until confirmed.
3. Test known queries after ingestion. A completed upload alone cannot prove ranking quality. Track cases where repeated chunks leave fewer results than requested.
4. During migration, compare top results, empty responses, latency and cost with the existing search under a feature flag. Preserve rollback until representative queries and withdrawal checks pass.

## HTTP and MCP

- Keep `GET /api/search`. Validate `q` and an optional integer limit with Zod. Call `search(c.env, site, q, limit)` inside Hono and return `c.json({ results })`.
- Return 400 for invalid input and 503 for upstream failure. Keep an empty result list for a successful query with no current matches. Avoid caching stale results.
- Expose the same function through a registered MCP tool with an input schema and structured output. A direct provider MCP connection skips this publication check.

## Keyboard and feedback

- Offer a visible search button and optional Cmd/Ctrl+K. Compose the labelled modal using `@theme.tools/ui`. Focus the input, keep Tab inside, close on Escape and restore focus to the opener.
- Debounce typing, abort the previous request and discard late responses by request sequence. Announce loading, result count, empty and retry states in a status region.
- Render titles and snippets as text with normal result links. Use Tab and Enter for links. Test touch, keyboard and screen reader flows.

## Evaluate ranking and federation

- Compare hybrid retrieval with keyword and vector baselines on a reviewed query set. Trial `ai_search_options.retrieval.boost_by` with `[{ field: 'timestamp', direction: 'desc' }]` for time-sensitive content.
- For federation use namespace search with a server-approved `ai_search_options.instance_ids` list. Validate each returned `instance_id` and join against the matching site's publication data. The single-site function above deliberately excludes federation.
- This guide covers retrieval, indexing and result presentation. Keep generation, general MCP transport and release orchestration in their respective workflows.
