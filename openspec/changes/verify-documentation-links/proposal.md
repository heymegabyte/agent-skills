## Why

The checker skips every 4xx response, drops query strings and can succeed without checking
any links. Automatic redirects can escape the initial host filter. These are high priority
because published reports can mask dead documentation and contact unintended services.

## What Changes

- Preserve the shell entry point, package scripts, exit codes and JSON envelope.
- Retain source locations and URL semantics while excluding credentials and unsafe targets.
- Bound concurrency, redirects, DNS and request time. Distinguish broken links from access restrictions.
- Exercise deterministic local fixtures and scan the real documentation offline.

## Impact

Node with native TypeScript support and Git are available in the source checkout. No new
package dependency, workflow dispatch or recurring network scans are required.
