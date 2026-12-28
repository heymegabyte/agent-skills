# Design: Skill-wide theme.tools integration

**Architect:** codex

**Architect Role:** assigned

## Approach

Use `rules/theme-tools-skill-integration.md` as the concise normative contract and `config/theme-tools-skill-map.json` as the machine-readable per-skill routing table. Canonical skills contain a short required reference rather than duplicated framework and vendor instructions. Generated Codex mirrors inherit canonical bodies; forged provider skills inherit the contract from their template.

The validator enumerates canonical numbered and approved named skills, verifies coverage, package ownership, thin-consumer semantics, contribution routing, conditional Figma behavior, telemetry routing, and generator/template adoption. It rejects stale claims that solo applications omit Sentry.

## Telemetry boundary

`@theme.tools/telemetry` is the canonical runtime:

- Sentry server-side error, trace, and release evidence for every Worker.
- PostHog product analytics, experiments, flags, and consented replay.
- GA4 acquisition and key-event reporting when applicable.
- GTM consented marketing and vendor tags when applicable.
- Langfuse for AI/LLM/agent spans with a 2500 ms fail-open boundary.
- Cloudflare runtime/infra telemetry and Promptfoo evaluation evidence.
- Site-specific systems only through typed adapters and explicit configuration.

Missing or disabled rails fail open without fabricating delivery. Consent, GPC, region, site policy, redaction, CSP, and duplicate-pageview behavior remain explicit. Browser bundles never import server credentials.

## UI boundary

Visual work searches ui.theme.tools manifests before implementation and contributes missing generic components upstream. Material UI changes require explicit approval of the current Figma artifact. Nonvisual skills carry the rule but apply the gate only when they produce or materially change UI.

## Migration

Preserve concurrent skill edits, append compact contract references, regenerate derived files, and validate semantic coverage. Do not hand-edit `.agents/skills` mirrors.
