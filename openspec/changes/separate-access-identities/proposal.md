## Why

The route guide offers Everyone for admin access, reuses an admin audience for a job and
assumes email is present. The MCP example imports a missing export. These high-priority
errors can admit unintended callers or prevent deployment.

## What Changes

- Document least-privilege policies, origin checks, separate machine identity and log coverage.
- Exercise real Hono and jose examples against local signed fixtures and mocked public keys.

## Impact

Only the architecture guide and MCP rule change. Existing Access applications and credentials
are outside this change. Consumers must substitute their own trusted configuration.

The adjacent MCP guidance trusts a caller-supplied identity for Token Vault exchange and
uses undefined token validation helpers. Extend the review to the full rule. Require
verified subject binding, distinct workload authentication and testable authorization checks.

The linked hardening reference still accepts a fallback credential and synthesizes an
unknown actor. Align the Worker rule, release checklist and verifier with the same identity
boundary. Reject a missing subject, wrong issuer and bearer-only requests in local fixtures.
