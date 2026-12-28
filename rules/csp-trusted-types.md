---
last_reviewed: 2026-06-29
superseded_by: null
name: "csp-trusted-types"
priority: 2
pack: "security"
triggers:
  - "csp"
  - "trusted types"
  - "content security policy"
  - "nonce"
  - "strict-dynamic"
paths:
  - "concern:cloudflare-workers"
  - "concern:hono-stack"
  - "org:website_build"
  - "src/worker/**"
  - "src/web/**"
---

# CSP Level 3 and Trusted Types

Apply a strict script policy and Trusted Types to every HTML surface. Verify effective behavior in supported browsers and inspect final edge responses.

## Core requirements

- Generate a fresh unpredictable nonce of at least 128 bits for each rendered response. Use the same value in the CSP and reviewed template elements.
- Include the nonce source and `'strict-dynamic'` in `script-src`. Restrict object loading and base changes. Configure resource directives from verified needs.
- Never add a nonce to arbitrary markup. Prevent downstream reuse of nonce-bearing HTML. Keep public static assets on their own cache policy.

## Trusted Types

- Enforce `require-trusted-types-for 'script'` and restrict `trusted-types` to audited names. Use `'none'` if no policy is needed.
- Prefer text and structured DOM operations. Require a maintained sanitizer for necessary rich HTML even where Trusted Types are unavailable.
- Reject identity policies and string evaluation. Validate any dynamic script destination against a closed registry before a trusted loader uses it.

## Violation triage workflow

- Define `Reporting-Endpoints` with a named HTTPS endpoint and use the same group in `report-to`. Support legacy reports only where needed.
- Accept bounded reports as untrusted input. Retain only coarse directive counts and release IDs. Exclude samples, raw URLs and identity data.
- Investigate actual directives and code paths. Correct the integration without weakening the enforced policy.

## Deployment checklist

- Evaluate Permissions Policy, COOP, COEP and CORP against sign-in popups, embeds, payments and cross-origin resources.
- Test a tighter candidate in report-only mode alongside the existing enforced policy. Report-only cannot meet the enforcement gate.
- Verify the enforcing header, fresh nonces across requests, blocked unapproved scripts and working approved interactions in supported browsers.
- Follow [the implementation reference](../reference/csp-trusted-types.md), [[quality-metrics]] and [[verification-loop]].
