---
description: "Reconcile scoped Cloudflare resources and verify approved changes."
argument-hint: "(optional project/domain)"
disable-model-invocation: true
---

# Cloudflare bootstrap

Use `$ARGUMENTS` to select the project and domain. Verify the account, zone, Worker, local repository and current access. Start with a read-only plan under [the Cloudflare agent policy](../rules/cloudflare-agent-fabric.md). Reconcile only approved differences.

## Inventory

- Discover installed official skills per client, the direct Cloudflare API MCP and its granted tools. Run `node bin/audit-cloudflare-mcp-fleet.mjs` from the shared checkout after checking its inputs. Treat missing authentication as unknown.
- Keep local stdio and loopback tools local. Evaluate approved remote HTTP servers for the MCP Portal. Verify user and downstream authorization independently. Keep broad management tools direct.
- Inspect existing AI Gateway routes, provider availability, budgets, timeouts and fallback behavior. Confirm the selected gateway before changing any routing. Keep internal subscription CLI traffic separate.
- Identify approved AI Search sources, audience restrictions and retention. Exclude secrets, private telemetry and unapproved documents. Validate retrieval against both allowed and denied examples.

## Apply and verify

- Use scoped credentials. Bind only required secrets to each Worker, keep ordinary configuration separate and never place account-management credentials in product Workers.
- Capture previous configuration and a recovery plan. Check for concurrent changes, reconcile by resource ID and verify each change by reading it back. On a timeout inspect state before retrying.
- For an authorized release run the project build and tests, verify the running version and exercise the production journey with Browser Run and isolated data. Keep trace IDs, route, latency, result and rollback references free of secrets.
- Report changed, unchanged, unavailable and pending resources. Recompute the plan to detect duplicate or residual work.
