# posthog-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

## Provider access

- Check local discovery with `tools/list` after initialization. Listing tools does not verify provider access.
- Inject only this provider’s raw token as `API_KEY` in this server process. The server adds the Bearer prefix. Keep secrets out of arguments and registration files.
- Use a scoped [personal API key](https://posthog.com/docs/api) for private endpoints. For EU Cloud set `POSTHOG_HOST` to `https://eu.posthog.com`. Only configure trusted HTTPS instance origins.
- Upstream requests reject redirects and omit ambient credentials. If a write returns `FETCH_ERROR`, check its outcome before retrying.

## Legacy client migration

Use the hardened package for new installations. Build and ship the entire `dist/` directory, including `mcp-error-response.js`.
Check `isError` before consuming JSON. HTTP failures expose `HTTP_ERROR` and a numeric status. Stop matching provider messages.
Invalid arguments return `VALIDATION_ERROR`. Transport failures return `FETCH_ERROR`. The 30-second deadline covers body reads.
The JSON limit is 1,048,576 bytes. Malformed bodies return `INVALID_JSON` and oversized bodies return `SIZE_LIMIT_EXCEEDED`.

Set `POSTHOG_HOST` to your [instance origin](https://posthog.com/docs/api). The default is `https://us.posthog.com`.
Supply the project or environment ID requested by each tool.

## Tools (13)

- `environments_dashboards_list` — GET /api/environments/{environment_id}/dashboards/
- `environments_events_list` — This endpoint allows you to list and filter events. It is effectively deprecated and is kept only for backwards compatibility. If you ever ask about it you will be advised to not use it... If you want to ad-hoc list o…
- `environments_insights_list` — DRF ViewSet mixin that gates coalesced responses behind permission checks. The QueryCoalescingMiddleware attaches cached response data to request.META["_coalesced_response"] for followers. This mixin runs DRF's initia…
- `environments_insights_create` — DRF ViewSet mixin that gates coalesced responses behind permission checks. The QueryCoalescingMiddleware attaches cached response data to request.META["_coalesced_response"] for followers. This mixin runs DRF's initia…
- `environments_persons_list` — This endpoint is meant for reading and deleting persons. To create or update persons, we recommend using the capture API, the `$set` and `$unset` properties, or one of our SDKs.
- `environments_query_create` — DRF ViewSet mixin that gates coalesced responses behind permission checks. The QueryCoalescingMiddleware attaches cached response data to request.META["_coalesced_response"] for followers. This mixin runs DRF's initia…
- `cohorts_create` — POST /api/projects/{project_id}/cohorts/
- `experiments_list` — List experiments for the current project. Supports filtering by status and archival state.
- `experiments_create` — Create a new experiment in draft status with optional metrics.
- `feature_flags_list` — Create, read, update and delete feature flags. See docs for more information on feature flags. If you're looking to use feature flags on your application, you can either use our JavaScript Library or our dedicated end…
- `feature_flags_create` — Create, read, update and delete feature flags. See docs for more information on feature flags. If you're looking to use feature flags on your application, you can either use our JavaScript Library or our dedicated end…
- `feature_flags_retrieve` — Create, read, update and delete feature flags. See docs for more information on feature flags. If you're looking to use feature flags on your application, you can either use our JavaScript Library or our dedicated end…
- `feature_flags_update` — Create, read, update and delete feature flags. See docs for more information on feature flags. If you're looking to use feature flags on your application, you can either use our JavaScript Library or our dedicated end…

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=posthog-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
