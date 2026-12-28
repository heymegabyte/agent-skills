---
skill: dynamic-sitemap-from-d1
version: 2.0.0
tags: [cloudflare, d1, seo, sitemap, workers, hono]
cross-links: [pseo-templates, hono-api, cf-d1-patterns]
---

# Build a sitemap from a D1 release

## Choose the public inventory

- Include only published, indexable canonical pages on the selected origin. Verify routes and rendered content separately. Reconcile static pages, articles, products, [programmatic pages](../15-site-generation/pseo-templates.md) and locales.
- Use a single URL set for a small release. For larger sites use a [sitemap index](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps) pointing to child files. Keep each file at or below 50,000 entries and 52,428,800 uncompressed UTF-8 bytes.
- Emit `lastmod` for significant content changes when the timestamp is known. A date or a full timestamp with zone works. Omit unknown values. Google ignores `priority` and `changefreq`.

## Freeze the release

Create a new projection with a reviewed migration. On existing sites backfill a separate revision and verify counts before promotion. Adding unique columns or expression defaults to populated tables needs a migration plan.

```sql
CREATE TABLE sitemap_entries (
  revision TEXT NOT NULL CHECK (length(revision) BETWEEN 1 AND 64),
  path TEXT NOT NULL CHECK (substr(path,1,1) = '/' AND substr(path,2,1) <> '/'),
  content_modified INTEGER CHECK (content_modified IS NULL OR content_modified >= 0),
  PRIMARY KEY (revision,path)
) STRICT;
```

- Materialize one reviewed set of paths under an immutable release ID. Include approved static pages and locale variants exactly once. Use Unix seconds for verified changes. Finalize all writes before reading.
- Validate inputs with the shared schema. Store canonical URL pathnames, including required percent encoding. This example uses root-relative paths without fragments or query variants and stable lowercase release IDs.
- Confirm the composite key supports the range query with `EXPLAIN QUERY PLAN`. A fresh D1 session starting at `first-primary` can see completed writes. Keep the revision immutable throughout generation.

## Write children before the index

Run the following JavaScript in the authorized release process. Supply the D1 session, a canonical HTTPS origin without trailing slash, the completed revision and an awaited writer for a separate release directory or R2 prefix. Use a new prefix for each retry.

```js
export async function publishSitemap(db, origin, revision, put, limit = 50000, budget = 52428800) {
  if (new URL(origin).origin !== origin || !origin.startsWith('https://')) throw Error('Invalid origin');
  if (!/^[a-z0-9-]{1,64}$/.test(revision)) throw Error('Invalid revision');
  if (!Number.isInteger(limit) || limit < 1 || limit > 50000 ||
      !Number.isInteger(budget) || budget < 1 || budget > 52428800) throw Error('Invalid limits');
  const encoder = new TextEncoder();
  const bytes = value => encoder.encode(value).byteLength;
  const open = name => '<?xml version="1.0" encoding="UTF-8"?>\n<' + name +
    ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  const header = open('urlset');
  const footer = '</urlset>\n';
  const overhead = bytes(header + footer);
  const children = [];
  let cursor = '';
  let entries = [];
  let size = overhead;

  async function flush() {
    if (children.length === 50000) throw Error('Use multiple top-level indexes');
    const name = 'sitemap-' + revision + '-' + (children.length + 1) + '.xml';
    await put(name, header + entries.join('') + footer);
    children.push('<sitemap><loc>' + origin + '/' + name + '</loc></sitemap>\n');
    entries = [];
    size = overhead;
  }

  const query = db.prepare(
    'SELECT path, content_modified FROM sitemap_entries WHERE revision = ? AND path > ? ORDER BY path LIMIT 500'
  );
  while (true) {
    const { results } = await query.bind(revision, cursor).all();
    if (!results.length) break;
    for (const { path, content_modified: stamp } of results) {
      const url = new URL(path, origin);
      if (url.origin !== origin || url.pathname !== path || url.href.length >= 2048 ||
          /[\u0000-\u0020\\?#]|%(?![0-9a-fA-F]{2})/.test(path)) throw Error('Invalid pathname');
      if (stamp !== null && (!Number.isSafeInteger(stamp) || stamp < 0 || stamp > 253402300799))
        throw Error('Invalid lastmod');
      const date = stamp === null ? '' : '<lastmod>' + new Date(stamp * 1000).toISOString() + '</lastmod>';
      const entry = '<url><loc>' + url.href.replaceAll('&', '&amp;') + '</loc>' + date + '</url>\n';
      const length = bytes(entry);
      if (overhead + length > budget) throw Error('Entry exceeds file budget');
      if (entries.length === limit || size + length > budget) await flush();
      entries.push(entry);
      size += length;
      cursor = path;
    }
  }
  if (!entries.length) throw Error('Empty release');
  await flush();
  const xml = open('sitemapindex') + children.join('') + '</sitemapindex>\n';
  if (bytes(xml) > 52428800) throw Error('Index exceeds protocol limit');
  await put('sitemap.xml', xml);
}
```

- `limit` and `budget` can lower the child limits for tests or memory constraints. The index retains its protocol limits. Multiple indexes must be submitted separately. Avoid nesting indexes.
- Keyset pagination advances by unique path within the fixed revision. Tune batch size to observed query limits. The writer must reject failed writes. Discard incomplete releases.
- This buffered example belongs in a release job with adequate memory. For large catalogs use smaller children and checkpoint completed batches outside visitor requests. Measure peak memory, query count and execution time.

## Serve the release

- Expose `GET` and `HEAD` at `/sitemap.xml` and each listed root-level child filename. Return `application/xml; charset=utf-8` with the exact bytes for GET. HEAD returns headers only. Missing files return 404 before SPA fallback.
- Use the site's existing Worker route or custom domain. For example, a zone route such as `www.example.org/sitemap*` includes the hostname and ends in a wildcard. Register `/robots.txt` separately if outside that route. Check static asset precedence.
- Use immutable child filenames only when retention permits. Verify children before switching the active index. Keep the prior release for rollback and expire obsolete files under the site's publication policy.
- Set explicit cache behavior for the mutable index. Cache API deletion affects the local data center. Invalidate the actual index and affected keys through the authorized zone process and verify the served revision.
- Let the delivery layer negotiate compression. Test identity and compressed responses and verify the decompressed XML and size. Do not attach an encoding header to plain bytes.

## Discovery and verification

- Include `Sitemap: https://www.example.org/sitemap.xml` with the real origin in the existing robots file. Preserve existing crawler directives. Submit the index through Search Console. The old Google ping endpoint is retired.
- Regenerate on authorized release changes. Monitor last successful revision, child counts, status, freshness and Search Console errors. A scheduled check must report drift without publishing.
- The catalog supports one URL set or one index of plain root-level XML files on the same origin. Use simple child filenames beginning with an alphanumeric, hyphen or underscore and ending in `.xml`. Other layouts require separate verification.
- Run `node 15-site-generation/validate-page-count.mjs <project>` for static output. Compare the complete planned public set separately. Missing HTML fails even if the page appears in a child file.
- For classified sites run `node 15-site-generation/validate-page-set-completeness.mjs --dir <project> --deployed-url <origin>`. Also inspect redirects, response content, canonical links and translations on the running release.
