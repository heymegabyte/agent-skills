## Decisions

- Request the supplied HTTP(S) URL first. For a site root or collection page, try [Squarespace RSS](https://support.squarespace.com/hc/en-us/articles/206543187-Finding-your-RSS-feed-URL), conventional feed paths and the existing Squarespace JSON fallback. JSON fields are a local compatibility contract.
- Bound downloads with [AbortSignal](https://nodejs.org/api/globals.html#class-abortsignal) and an 8 MiB decoded response limit. Only accept HTTP 200 responses. Keep explicit queries scoped to the supplied URL.
- Parse [RSS channel items](https://www.rssboard.org/rss-specification) and [Atom entries](https://www.rfc-editor.org/rfc/rfc4287) with [saxes](https://github.com/lddubeau/saxes). Respect [XML Base](https://www.w3.org/TR/xmlbase/) and resolve [relative references](https://nodejs.org/api/url.html#new-urlinput-base).
- Use [parse5 fragments](https://parse5.js.org/functions/parse5.parseFragment.html) for encoded HTML. Drop script, style and template content. Do not load embedded resources.
- Require title, HTTP(S) permalink, date and article text for every post. This import contract is stricter than RSS. Accept RSS dates, [RFC 3339 timestamps](https://www.rfc-editor.org/rfc/rfc3339) and millisecond timestamps from Squarespace. Return UTC ISO strings.
- This adapter imports one feed window. Summaries can be shorter than the source and feeds can omit older posts. Cross-check the source inventory before replacing a corpus.

## Verification

Use loopback-only tests covering discovery order, XML namespaces, CDATA, HTML, redirects, date normalization, payload limits and mixed valid/invalid batches. No live posting.
