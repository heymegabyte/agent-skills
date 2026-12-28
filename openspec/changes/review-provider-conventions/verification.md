# Provider conventions review

## Evidence by decision

- The short descriptions in the Cursor, Devin and Goose adapters diverged from the full stack. The generator now owns the short description and checks links with [Node lstat](https://nodejs.org/docs/latest-v24.x/api/fs.html#fspromiseslstatpath-options). The test exercises a symlink and an unowned field.
- Keep [Cursor rules](https://cursor.com/docs/context/rules), [Kiro steering](https://kiro.dev/docs/steering/), [Continue rules](https://docs.continue.dev/customize/deep-dives/rules) and [Aider conventions](https://aider.chat/docs/usage/conventions.html) in their respective formats. Local file checks cover shared wording. They do not demonstrate activation by every native client.
- The runbook distinguishes [Claude memory](https://code.claude.com/docs/en/memory), [skills](https://code.claude.com/docs/en/skills), [hooks](https://code.claude.com/docs/en/hooks), [settings](https://code.claude.com/docs/en/settings) and [subagents](https://code.claude.com/docs/en/sub-agents). Platform-specific capabilities need local confirmation.
- Verify [MCP transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) and [tool availability](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) separately. Configuration alone cannot prove successful invocation.
- [Workers KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) cannot enforce atomic deduplication. Use a unique [D1 receipt](https://developers.cloudflare.com/d1/worker-api/d1-database/) and preserve retryable work through [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment) and [Inngest retries](https://www.inngest.com/docs/guides/handling-idempotency).
- Read [Stripe](https://docs.stripe.com/rate-limits) and [GitHub](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) limits per service. Avoid a single hard-coded throughput assumption.

## Verification

- Reproduced adapter drift before fixing it. All five adapter checks pass, including receipt replay in local SQLite. This does not test a production payment processor.
- Compiled the [Hono](https://hono.dev/docs/guides/rpc) starter with strict TypeScript and Hono 4.13.26. The health route returned the expected status field and an unknown path returned HTTP 404.
- Verified 52 skill mirrors and three manifests. The extracted npm archive includes 541 required files after repairing sibling links and the process command dependency.
- The integrated Node suite passed 64 checks. Platform policy and agent profile suites passed 20 and four checks respectively. The gateway passed 39 tests and 23 golden cases.
- Scope covers selected runbook claims, shared descriptors and distribution. Historical inventory, live provider access and downstream application behavior require separate verification.

## Dispatch follow-up

The [Gemini instruction file](https://geminicli.com/docs/cli/gemini-md/) mentioned the default but omitted the one-off restriction on [manual dispatch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) and the profile reference. A sixth test failed against GEMINI.md and passed after projecting the shared clause. No workflow settings changed.
