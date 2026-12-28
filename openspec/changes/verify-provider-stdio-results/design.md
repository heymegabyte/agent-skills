# Confirmed issue and page results

## Decision

The runner keeps list arrays as text and exposes Sentry continuations in result metadata. Organization-scoped issue operations use the supplied organization or SENTRY_ORG. Check-in previews intentionally omit unknown deployment fields.

Page creation stays local by default. Remote writes require destination notion and a parent page UUID. Select destination local when reading local results on a configured host. Search returns exact local filenames so pages with matching stems stay distinct.

## Section research

The review covers the Sentry and Notion adapters. Other providers and the executor remain separately tracked.

### mcp-servers/paperclip-mcp-stdio-runner.mjs

- Lines 710–721. Require HTTP success before reading the Sentry result. Never forward a rejected response as tool content. [MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 722–731. Build query parameters and retain the array response for existing callers. [Node.js](https://nodejs.org/api/url.html).
- Lines 732–741. Read a next cursor only from a link advertising more results. Do not follow returned links. [Sentry](https://docs.sentry.io/api/pagination/).
- Lines 742–752. Expose cursor selection on the organization catalog. [Sentry](https://docs.sentry.io/api/organizations/list-your-organizations/).
- Lines 753–764. Describe the project listing as one organization-scoped page. [Sentry](https://docs.sentry.io/api/organizations/list-an-organizations-projects/).
- Lines 765–779. Keep an optional project filter and the requested issue query. [Sentry](https://docs.sentry.io/api/events/list-an-organizations-issues/).
- Lines 780–793. Describe issue metadata independently of individual events. [Sentry](https://docs.sentry.io/api/events/retrieve-an-issue/).
- Lines 794–808. Scope event pagination to one organization and issue. [Sentry](https://docs.sentry.io/api/events/list-an-issues-events/).
- Lines 809–822. Keep the update enum aligned with issue status values. [Sentry](https://docs.sentry.io/api/events/update-an-issue/).
- Lines 823–837. Advertise a local event receipt and the expected trace identifier format. [W3C](https://www.w3.org/TR/trace-context/).
- Lines 838–850. Require a release listing scope and support pagination. [Sentry](https://docs.sentry.io/api/releases/list-an-organizations-releases/).
- Lines 851–866. Describe a local check-in preview. A preview does not confirm delivery. [Sentry](https://docs.sentry.io/api/crons/retrieve-checkins-for-a-monitor/).
- Lines 867–876. Separate organization discovery from scoped resources and reject missing scope. [Sentry](https://docs.sentry.io/api/organizations/list-an-organizations-projects/).
- Lines 877–882. Use the project path only for a selected project. [Sentry](https://docs.sentry.io/api/events/list-a-projects-issues/).
- Lines 883–894. Check the returned issue identity and requested state after updates. [Sentry](https://docs.sentry.io/api/events/update-an-issue/).
- Lines 895–910. Validate nonzero trace identifiers and construct a fresh identifier when omitted. [W3C](https://www.w3.org/TR/trace-context/).
- Lines 911–921. Omit unknown release and environment values and explicitly mark the preview undelivered. [Sentry](https://docs.sentry.io/api/crons/retrieve-checkins-for-a-monitor/).
- Lines 1008–1020. Offer local text search and remote title search with a continuation cursor. [Notion](https://developers.notion.com/reference/post-search).
- Lines 1021–1027. Declare page properties and Markdown as distinct remote content. [Notion](https://developers.notion.com/reference/retrieve-a-page).
- Lines 1028–1038. Limit explicit remote creation to page parents. Record that creation is non-idempotent. [Notion](https://developers.notion.com/reference/parent-object).
- Lines 1039–1043. Compare normalized UUIDs while preserving provider identifiers. [Notion](https://developers.notion.com/reference/retrieve-a-page).
- Lines 1044–1054. Pin the API version and validate HTTP and JSON errors before reading the payload. [Notion](https://developers.notion.com/reference/versioning).
- Lines 1055–1060. Require explicit remote creation and a configured workspace. Local reads remain selectable. [MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- Lines 1061–1069. Preserve the search cursor and reject incomplete continuations. [Notion](https://developers.notion.com/reference/post-search).
- Lines 1070–1082. Create a child page and check its identity and parent before returning confirmation. [Notion](https://developers.notion.com/reference/post-page).
- Lines 1083–1095. Match properties and Markdown identities and retain truncation and unknown-block evidence. [Notion](https://developers.notion.com/reference/retrieve-page-markdown).
- Lines 1096–1109. Preserve Unicode titles and use exclusive creation to protect existing pages. [Node.js](https://nodejs.org/api/fs.html).
- Lines 1110–1123. Read regular files only, retain extensions and avoid creating directories during search. [Node.js](https://nodejs.org/api/fs.html).
- Lines 1124–1129. Resolve full filenames and legacy Markdown stems against the local inventory. [Node.js](https://nodejs.org/api/fs.html).

### tests/provider-stdio-results.test.mjs

- Lines 1–11. Use the checked-in adapter and fixed page identities. [Node.js](https://nodejs.org/api/fs.html).
- Lines 12–29. Create an isolated home and a local transport with controlled responses. [Node.js](https://nodejs.org/api/test.html).
- Lines 30–49. Correlate one request with a bounded child process and inspect its request journal. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 50–59. Exercise HTTP failures and error objects returned with a success status. [Notion](https://developers.notion.com/reference/status-codes).
- Lines 60–72. Mutate the returned issue identity and status separately. [Sentry](https://docs.sentry.io/api/events/update-an-issue/).
- Lines 73–85. Check both continuation states and preserve array content. [Sentry](https://docs.sentry.io/api/pagination/).
- Lines 86–97. Check trace syntax and distinguish preview fields from observations. [W3C](https://www.w3.org/TR/trace-context/).
- Lines 98–108. Verify same-stem Markdown and JSON files can both be retrieved. [Node.js](https://nodejs.org/api/fs.html).
- Lines 109–117. Ensure collisions and unsupported parents cannot overwrite data. [Node.js](https://nodejs.org/api/fs.html).
- Lines 118–130. Preserve incomplete Markdown indicators and reject another page’s response. [Notion](https://developers.notion.com/reference/retrieve-page-markdown).
- Lines 131–143. Verify parent selection and a contradictory response without a local fallback. [Notion](https://developers.notion.com/reference/parent-object).
- Lines 144–160. Verify account and project paths with encoded query text. [Sentry](https://docs.sentry.io/api/events/list-a-projects-issues/).
- Lines 161–172. Check continuation forwarding and the explicit local read override. [Notion](https://developers.notion.com/reference/post-search).
- Lines 173–181. Exercise Unicode local creation and a missing remote parent. [Notion](https://developers.notion.com/reference/post-page).
