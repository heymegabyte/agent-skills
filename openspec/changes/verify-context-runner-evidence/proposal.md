# Verify context runner evidence

## Why

- The readiness probe accepts marker text in unrelated graph fields and nonempty MCP responses without verifying successful protocol negotiation or actual stats.
- The RTK fixture trusts an executable named by a saved receipt. A release or policy change can leave this evidence stale.

## What Changes

- Require a successful index of the disposable project and a matching function row from the fixture file.
- Verify MCP framing, IDs, negotiated protocol, tools capability and text results before reporting readiness.
- Compare the receipt with a new pinned local doctor inspection. Reject invalid evidence without echoing tool payloads.

## Impact

- Applies only to local readiness checks. Preserve the existing CLI, success fields, degraded stage diagnostics and workflow invocation.
