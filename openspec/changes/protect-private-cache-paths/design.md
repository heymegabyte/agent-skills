## Decisions

- Cloudflare applies the [last conflicting setting](https://developers.cloudflare.com/cache/how-to/cache-rules/order/). Disjoint path prefixes keep our two rules independent of ordering.
- Use [origin-controlled cache settings](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/). Only the publisher knows which URLs carry content hashes.
- A description prefix identifies managed rules. Reject conflicting or duplicate managed rules even if a corrected rule already exists. Review other custom rules separately.
- Preserve existing policies on conflict. An authorized operator must reconcile old rules, purge affected edge entries and version mutable URLs already cached by browsers.
