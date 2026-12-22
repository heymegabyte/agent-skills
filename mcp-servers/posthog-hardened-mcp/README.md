# PostHog MCP over stdio

The [tool inventory](mcp-server/README.md) covers 13 operations. This adapter can change live flags, experiments, cohorts and insights.
Use a scoped [personal API key](https://posthog.com/docs/api/personal-api-keys) and grant only the permissions needed for the task.

## Local call budget

- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.
- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.
- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.
- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.

## Build and verify offline

From this directory with Node.js 24, run the following commands.

```sh
cd mcp-server
npm ci --ignore-scripts
npm run build
node --test test/stdio.test.mjs
```

The SDK test launches the compiled server with synthetic credentials and replaces fetch in the child process.
For normal use, configure a stdio client to run Node with the absolute path to the compiled `dist/index.js`.

## Configure the client environment

- Set `POSTHOG_PERSONAL_API_KEY` through your secret manager. The adapter falls back to `POSTHOG_API_KEY` and then legacy `API_KEY`. Avoid inheriting unrelated keys.
- Set `POSTHOG_PROJECT_ID` for project tools. The previous implicit project has been removed.
- Set `POSTHOG_ENVIRONMENT_ID` for environment tools. If omitted, the adapter uses the configured project ID.
- Set `POSTHOG_HOST` to the trusted HTTPS origin for your region or deployment. It defaults to `https://us.posthog.com`. Paths, embedded credentials and redirects are rejected.

## Request and response limits

- Tool arguments may occupy up to 64 KiB of serialized UTF-8. The adapter checks this after MCP decoding. Unknown top-level fields fail validation.
- Lists accept limits from 1 to 1,000 and offsets from 0 to 100,000. Query and insight creation require a nonempty query object.
- Flag edits use PATCH with a positive ID and at least one changed field. Check current state before retrying a timed-out write.
- The 30-second fetch deadline includes body reads. Responses over 1 MiB fail without returning partial content.
- Check `isError` before parsing results. Errors use a code and message or the legacy detail fields for throttling and missing flags.
- Successful results can contain personal data. The stdio handler does not apply the separate audit or PII helpers.
