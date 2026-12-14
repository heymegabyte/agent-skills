# Count successful first saves

A fixed percentage and separate completion flag drifted from real work. The prior guide assumed a team invitation, universal benchmark targets and guaranteed motivational effects. Keep setup optional and test task success. Prefer D1 to an eventually consistent progress record in [KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/). Route welcome mail through the estate’s transactional provider.

## Section research

### 06-build-and-slice-loop/onboarding-and-first-run.md

- Lines 1–14. Use an optional task-led introduction for members with setup needs. [tips](https://developer.apple.com/design/human-interface-guidelines/onboarding?changes=_6), [task](https://design-system.service.gov.uk/components/task-list/).
- Lines 15–17. Show accurate step labels and preserve edits on failure. [progress](https://www.w3.org/WAI/tutorials/forms/multi-page/), [aria](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current), [error](https://www.w3.org/WAI/tutorials/forms/notifications/), [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Lines 18–20. Offer a return path and support reduced motion and keyboard dismissal. [motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [mail](https://design-system.service.gov.uk/patterns/confirmation-pages/).
- Lines 21–34. Use a strict membership key with constrained timestamps and preferences. [strict](https://www.sqlite.org/stricttables.html), [d1](https://developers.cloudflare.com/d1/worker-api/d1-database/).
- Lines 35–41. Bind membership inputs and keep the initial start time on retry. [bind](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [sql](https://sqlite.org/lang_upsert.html).
- Lines 42–47. Toggle the preference independently without advancing progress. [update](https://sqlite.org/lang_update.html), [tips](https://developer.apple.com/design/human-interface-guidelines/onboarding?changes=_6).
- Lines 48–58. Record a single milestone with a conditional update and verify consistent progress. [d1](https://developers.cloudflare.com/d1/worker-api/d1-database/), [update](https://sqlite.org/lang_update.html), [txn](https://www.sqlite.org/lang_transaction.html), [batch](https://developers.cloudflare.com/d1/best-practices/read-replication/).
- Lines 59–68. Separate welcome mail delivery from product events. [message](https://docs.aws.amazon.com/ses/latest/dg/send-email-concepts-process.html), [ses](https://docs.aws.amazon.com/ses/latest/dg/monitor-sending-activity-using-notifications.html), [delivery](https://docs.aws.amazon.com/ses/latest/dg/monitor-sending-activity.html), [mail](https://design-system.service.gov.uk/patterns/confirmation-pages/).
- Lines 69–82. Restrict the eligible cohort and define empty and partial windows. [ctes](https://www.sqlite.org/lang_with.html), [agg](https://www.sqlite.org/lang_aggfunc.html), [funnel](https://posthog.com/docs/product-analytics/funnels).
- Lines 83–87. Compare observed events under a consistent membership identity, time window and privacy settings. [events](https://posthog.com/docs/getting-started/send-events), [funnel](https://posthog.com/docs/product-analytics/funnels), [retention](https://posthog.com/docs/product-analytics/retention), [analytics](https://posthog.com/docs/privacy/data-collection).
- Lines 88–96. Use capability, opportunity and motivation as prompts for observation. Preserve control over suggestions. [comb](https://pubmed.ncbi.nlm.nih.gov/21513547/), [fogg](https://www.behaviormodel.org/), [user](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing), [ai](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/).
- Lines 97–103. Check actual task completion, state isolation and recovery with participants. [user](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing), [error](https://www.w3.org/WAI/tutorials/forms/notifications/), [motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [funnel](https://posthog.com/docs/product-analytics/funnels).

### tests/first-run.test.mjs

- Lines 1–19. Run the distributed SQL blocks in an isolated in-memory database. [node](https://nodejs.org/api/sqlite.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 20–44. Exercise replay, workspace separation and independent dismissal. [sql](https://sqlite.org/lang_upsert.html), [update](https://sqlite.org/lang_update.html).
- Lines 45–53. Reject invalid flags and dates and check zero-row outcomes. [strict](https://www.sqlite.org/stricttables.html), [update](https://sqlite.org/lang_update.html).
- Lines 54–66. Exercise an empty cohort, partial observation, exact cutoffs and a fractional rate. [agg](https://www.sqlite.org/lang_aggfunc.html), [funnel](https://posthog.com/docs/product-analytics/funnels).
- Lines 67–75. Observe a transaction rollback after a conflicting draft insert. [txn](https://www.sqlite.org/lang_transaction.html), [d1](https://developers.cloudflare.com/d1/worker-api/d1-database/).

## External boundary

SQLite verifies the five snippets locally. The rollback fixture uses a local constraint conflict. D1 replication, delivery through SES and PostHog, usability and assistive technology need independent consumer checks.
