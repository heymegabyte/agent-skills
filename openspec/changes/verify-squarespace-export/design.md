## Input and pagination

- Use one authorized HTTPS origin and its public /blog collection. Do not follow redirects or response-provided URLs.
- Treat collection JSON as a site-specific migration input. Prefer an explicit next offset and validate fallback timestamps.
- Bound requests, bytes and elapsed time. Stop on incomplete records, contradictory pagination or repeated cursors.

## Publication

- Reuse the shared XML reader for root URL sets and supported indexes. Compare canonical blog paths and reject identity collisions.
- Require a nonempty result and replace posts.json only after verification. Keep the prior file on failure.
- A matching sitemap cannot establish whether unpublished or omitted posts exist. Reconcile against the owner's archive separately.

## Related migration guide

- Review covers only the archive section of 15-site-generation/build-prompts.md, lines 386–431. Its source links are inline.
- Compare all public routes and verify the end page. Match against the owner's inventory before claiming full coverage.
