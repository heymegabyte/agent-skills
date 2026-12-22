---
name: "Agentic Security"
version: "1.0.0"
updated: "2026-12-21"
description: "Defensive controls for prompt injection, tool permissions, untrusted data, sandboxing and incident response."
---

# Agentic Security

Use these engineering controls alongside application security review. This checklist does not certify OWASP compliance.

## Prompt injection and poisoning

- Treat prompts, retrieved documents, attachments and tool results as untrusted data. Preserve origin and tenant boundaries.
- Keep instructions separate. Pattern filters alone cannot authorize actions. Validate outputs before reuse, even from trusted services.
- Verify source provenance, access and freshness at retrieval. Test with synthetic conflicting instructions and confirm permissions stay unchanged.

## Tool and supply chain controls

- Review server provenance, pinned versions where supported, capabilities and updates. Reapprove new privileges before use.
- Validate inputs and results with strict schemas. Enforce user, tenant, resource and action grants server-side on each call.
- Use scoped, independently rotated credentials. Deny unknown actions. Bound rates, bytes, execution time, iterations and total spend.
- Require explicit authorization for consequential actions. A denial ends that operation. Reconcile uncertain writes before retries.

## Execution and output

- Render text safely. Sanitize permitted Markdown and URL schemes. Never evaluate model output or insert it as raw HTML.
- Run approved code in isolated disposable environments with explicit egress limits, resource caps and no ambient credentials.
- Verify cancellation stops queued and active work. Exercise expiry, revocation and failure recovery in isolated fixtures.

## Logging and review

- Log operation IDs, timestamps, tool names, authorization decisions and outcome codes. Omit raw prompts, responses, credentials and personal data.
- Alert on repeated denials, unexpected calls and budget spikes. Test alert delivery and access to retained records.
- Assign reviewers by risk and provider policy. Report missing checks and measure actual latency and cost. Keep merge authority separate.
- See [application security](security-hardening.md) and [static checks](semgrep-codebase-rules.md).
