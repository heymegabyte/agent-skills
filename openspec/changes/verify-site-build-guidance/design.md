## Review decisions

- Keep all 66 topic headings. Replace unavailable validator filenames with acceptance checks. A named outcome still requires evidence in the consuming repository.
- Check [Cloudflare rule order](https://developers.cloudflare.com/workers/static-assets/redirects/) and [the old URL inventory](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes) before accepting a migration.
- Preserve [HTML attribution](https://html.spec.whatwg.org/multipage/grouping-content.html) and [visible facts](https://developers.google.com/search/docs/appearance/structured-data/sd-policies). Omit synthetic portraits and unverified ratings.
- Check [keyboard and motion behavior](https://www.w3.org/TR/WCAG22/), [stream teardown](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) and [timing disclosures](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Server-Timing) in addition to markup.
- Distinguish [Responses and Chat Completions](https://developers.openai.com/api/docs/guides/structured-outputs/) from [Claude JSON output](https://platform.claude.com/docs/en/build-with-claude/structured-outputs). Revalidate before persisting and test failure paths.
- No deployed site, live payment, generation spend or provider call is required for these source tests. The review covers named checks and changed passages. Legacy defaults, product paths and numeric targets still need project-specific verification.
