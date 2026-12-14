# Feedback records and publication boundaries

The earlier example used a fractional rating schema, copied referrers and never created the testimonial table. The revised sample separates publication authority from private intake. Consent history, moderation records and production adapters belong to the consumer.

## Section research

### 13-observability-and-growth/user-feedback-collection.md

- Lines 1–10. Separate private ratings from endorsements and surveys. [privacy](https://www.w3.org/TR/privacy-principles/), [testimonials](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers), [nps](https://www.netpromotersystem.com/about/measuring-your-net-promoter-score/).
- Lines 11–15. Use a gated React dialog with native group semantics and keyboard controls. [flags](https://posthog.com/docs/feature-flags/adding-feature-flag-code), [react](https://react.dev/reference/react-dom/components/input), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [forms](https://www.w3.org/WAI/tutorials/forms/grouping/), [modal](https://www.w3.org/WAI/ARIA/apg/patterns/radio/).
- Lines 16–18. Align field limits and preserve drafts after an error. [length](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/maxlength), [errors](https://www.w3.org/WAI/tutorials/forms/notifications/), [privacy](https://www.w3.org/TR/privacy-principles/).
- Lines 19–31. Use strict storage and one key per site, member and submission. [sql](https://www.sqlite.org/stricttables.html), [sqlite](https://www.sqlite.org/lang_upsert.html), [time](https://www.sqlite.org/lang_datefunc.html).
- Lines 32–42. Default new quotes to a private state and separate consent from moderation. [sql](https://www.sqlite.org/stricttables.html), [quote](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking).
- Lines 43–48. Validate a scoped request and read the saved record consistently. [hono](https://hono.dev/docs/guides/validation), [zod](https://zod.dev/basics), [consistency](https://developers.cloudflare.com/d1/best-practices/read-replication/).
- Lines 49–56. Check integral ratings and count the same string units as the form. [length](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/maxlength), [react](https://react.dev/reference/react-dom/components/input).
- Lines 57–66. Use bound parameters and detect replays without overwriting private content. [sqlite](https://www.sqlite.org/lang_upsert.html), [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [returning](https://www.sqlite.org/lang_returning.html).
- Lines 67–78. Distinguish an empty sample from a neutral score. [nps](https://www.netpromotersystem.com/about/measuring-your-net-promoter-score/).
- Lines 79–86. Keep attributed endorsements accurate and subject to review. [quote](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking), [testimonials](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers), [privacy](https://www.w3.org/TR/privacy-principles/).
- Lines 87–104. Limit approval to pending records and recheck permission at read time. [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [consistency](https://developers.cloudflare.com/d1/best-practices/read-replication/), [privacy](https://www.w3.org/TR/privacy-principles/).
- Lines 105–108. Set product-specific eligibility windows and offer a follow-up. [surveys](https://posthog.com/docs/surveys/creating-surveys), [nps](https://www.netpromotersystem.com/about/measuring-your-net-promoter-score/).
- Lines 109–113. Analyze cohorts separately and keep analytics delivery independent. [nps](https://www.netpromotersystem.com/about/measuring-your-net-promoter-score/), [trends](https://posthog.com/docs/product-analytics/trends/overview), [analytics](https://posthog.com/docs/product-analytics/capture-events), [d1batch](https://developers.cloudflare.com/d1/worker-api/d1-database/).
- Lines 114–117. Discover available tools and minimize the triage mirror. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [notion](https://developers.notion.com/reference/query-a-data-source), [notioncreate](https://developers.notion.com/reference/post-page), [privacy](https://www.w3.org/TR/privacy-principles/).
- Lines 118–120. Supplement automated checks with real users and synthetic test data. [browser](https://playwright.dev/docs/accessibility-testing), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [surveys](https://posthog.com/docs/surveys/creating-surveys).

### tests/user-feedback.test.mjs

- Lines 1–41. Extract the executable snippets and adapt SQLite to the bound statement interface. [db](https://nodejs.org/api/sqlite.html), [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [test](https://nodejs.org/api/test.html).
- Lines 42–52. Compare retry and conflict results and check site separation. [sqlite](https://www.sqlite.org/lang_upsert.html), [assert](https://nodejs.org/api/assert.html).
- Lines 53–68. Check malformed input and the exact UTF-16 boundary. [length](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/maxlength), [assert](https://nodejs.org/api/assert.html).
- Lines 69–86. Verify the public read before approval and after withdrawal. [privacy](https://www.w3.org/TR/privacy-principles/), [db](https://nodejs.org/api/sqlite.html).
- Lines 87–94. Exercise passive responses, invalid scores and empty cohorts. [nps](https://www.netpromotersystem.com/about/measuring-your-net-promoter-score/), [test](https://nodejs.org/api/test.html).

## External boundary

Tests run in local SQLite with a D1 method adapter. They do not verify hosted replication, user interactions, consent history, remote sync or event delivery.
