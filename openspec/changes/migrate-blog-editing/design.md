## Implementation

- Supply approved text through stdin to [Codex noninteractive mode](https://developers.openai.com/codex/noninteractive/). Use a temporary directory, read-only sandbox, ChatGPT login, output schema and process deadline. Recheck the response locally.
- The importer must reproduce the normalized source text in order. The enhancer keeps block order, explicit quotations and numeric facts. Require human review of meaning and names before publication.
- Accept relevant [descriptive links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) to known routes. Treat the excerpt range as an editorial policy. [Google](https://developers.google.com/search/docs/appearance/snippet) may choose different text.
- [Node file operations](https://nodejs.org/docs/latest-v24.x/api/fs.html) stage a sibling file and rename after a freshness check under a [SQLite writer reservation](https://sqlite.org/lang_transaction.html). A source changed by an unrelated editor after the last check can still race publication. Interrupted image publication may leave unused content-addressed assets.
- Dependencies are read-blog-feeds, preserve-blog-corpus and preserve-blog-images. Bundle required parsers in the npm package for offline installation.

## Tests

Use loopback fixtures, a fake CLI, malformed or late responses, stale writes, exact text and quote checks, duplicate titles, partial feeds and a clean package installation. No live publication or remote provider calls.
