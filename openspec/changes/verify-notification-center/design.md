# Keep the inbox consistent across pages

The original UI calculated unread totals from twenty rows, recorded reads before confirming success and kept polling after unmount. A single channel flag could not express category choices. Follow the repository’s psnotify policy for the Durable Object boundary and the current React stack for the bell.

## Section research

### 06-build-and-slice-loop/notification-center.md

- Lines 1–22. Validate the transition and distinguish durable updates from transient status. [do](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/), [zod](https://hono.dev/docs/guides/validation), [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Lines 23–42. Separate each recipient’s storage and derive a visible projection with stable sequence numbers. [storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/), [sqliteDO](https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/), [strict](https://www.sqlite.org/stricttables.html), [rowid](https://www.sqlite.org/autoinc.html), [view](https://www.sqlite.org/lang_createview.html).
- Lines 43–65. Deduplicate replays and bind actions to existing records. Use the prior snapshot cutoff. [sqlite](https://sqlite.org/lang_UPSERT.html), [order](https://www.sqlite.org/lang_select.html), [storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/).
- Lines 66–82. Page by sequence, then read the global summary within the same storage transaction. [order](https://www.sqlite.org/lang_select.html), [tx](https://developers.cloudflare.com/durable-objects/api/storage-api/), [storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/).
- Lines 83–102. Derive the scope from server state and resolve preferences by category. [hono](https://hono.dev/docs/api/context), [zod](https://hono.dev/docs/guides/validation), [do](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/), [forms](https://www.w3.org/WAI/tutorials/forms/grouping/).
- Lines 103–125. Ignore obsolete refreshes and dispose subscriptions and timers during cleanup. [effect](https://react.dev/reference/react/useEffect), [store](https://react.dev/reference/react/useSyncExternalStore), [visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API), [ok](https://developer.mozilla.org/en-US/docs/Web/API/Response/ok).
- Lines 126–131. Prefer accessible disclosure controls with separate actions, links and status feedback. [disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/), [buttons](https://www.w3.org/WAI/ARIA/apg/patterns/button/), [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Lines 132–135. Group settings by category and request permission only from an explicit action on a supported platform. [forms](https://www.w3.org/WAI/tutorials/forms/grouping/), [permission](https://developer.mozilla.org/en-US/docs/Web/API/Notification/requestPermission_static), [ios](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
- Lines 136–140. Reconcile existing registrations and distinguish subscription, withdrawal, acceptance and delivery. [push](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/subscribe), [subscription](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/getSubscription), [ready](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/ready), [unsubscribe](https://developer.mozilla.org/en-US/docs/Web/API/PushSubscription/unsubscribe), [ses](https://docs.aws.amazon.com/ses/latest/dg/monitor-using-event-publishing.html), [list](https://listmonk.app/docs/configuration/).
- Lines 141–145. Keep digest work replayable and recheck choices at dispatch. [alarms](https://developers.cloudflare.com/durable-objects/api/alarms/), [storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/).

### tests/notification-center.test.mjs

- Lines 1–25. Read and execute all seven SQL examples and the adapter on local Node fixtures. [sql](https://nodejs.org/api/sqlite.html), [testing](https://nodejs.org/api/test.html).
- Lines 26–40. Verify independent inboxes and repeated event delivery. [do](https://developers.cloudflare.com/durable-objects/concepts/what-are-durable-objects/), [sqlite](https://sqlite.org/lang_UPSERT.html).
- Lines 41–67. Exercise pagination, concurrent arrivals, cutoff replay and archive visibility. [order](https://www.sqlite.org/lang_select.html), [view](https://www.sqlite.org/lang_createview.html), [sqlite](https://sqlite.org/lang_UPSERT.html).
- Lines 68–75. Require saved choices and push readiness. [push](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/subscribe), [subscription](https://developer.mozilla.org/en-US/docs/Web/API/PushManager/getSubscription).
- Lines 76–95. Reject current failures and ignore late completions after cleanup. [effect](https://react.dev/reference/react/useEffect), [testing](https://nodejs.org/api/test.html).

## External boundary

A separate local Miniflare 5.20261208.1 SQLite Durable Object run returned twenty rows with twenty-three unread and retained the twenty-fourth arrival after marking the prior snapshot read. Hosted psnotify, browser permissions, screen readers, digest execution and actual provider delivery require separate evidence.
