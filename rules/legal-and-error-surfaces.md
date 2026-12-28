---
last_reviewed: 2026-10-04
superseded_by: null
name: "legal-and-error-surfaces"
priority: 2
pack: "website-build"
triggers:
  - "privacy policy"
  - "cookie consent"
  - "consent banner"
  - "accessibility statement"
  - "terms of service"
  - "404 page"
paths:
  - "org:website_build"
---

# Legal and Error Surfaces

Use these release defaults on every site. Verify legal requirements separately for the operator, market, data flows and service.

## Error pages

- Follow [[custom-error-pages]]. Serve a genuine 404 for missing pages, 500 for unexpected server failures and 503 for temporary unavailability.
- Offer navigation, contact and a safe retry where appropriate. Keep traces, tokens and personal data out of public responses. Never replay writes automatically.

- Exercise direct requests and client navigation. Check the actual HTTP response before relying on a branded error view. Test offline fallback separately.

## Privacy Policy

- Link `/privacy` from the footer. Identify the operator, purposes, legal bases where applicable, data categories, recipients, retention, transfers and rights.
- Match disclosures to observed collection, including logs and forms. Include effective date and a usable request channel.
- Follow [[compliance]] for proportionate verification, exceptions, retention and deletion. Avoid promising unconditional erasure or a universal statutory workflow.

## Cookie and tracking controls

- Default optional analytics and advertising off. Offer equally accessible accept, reject and preference controls. Make withdrawal easy.
- Assess essential storage and third-party security tools by purpose and jurisdiction. Document any exemption instead of assuming it.

- For a no-transmission-before-consent policy, block optional tags before opt-in. Advanced Consent Mode can send cookieless signals despite denied storage.
- Inspect storage and network activity before choice, after refusal, after acceptance and after withdrawal.

- Check applicable sale and sharing opt-outs, including Global Privacy Control. A cookie banner alone cannot satisfy every rights request.

## Accessibility statement

- Link `/accessibility` with the project WCAG 2.2 AA target, actual assessment scope and date, known limitations and feedback channel.

- Check the current US Title II requirements for covered public entities. Keep project targets distinct from the legally applicable standard.

- For EU services, verify European Accessibility Act scope, applicable national law, exceptions and transition dates.

## Terms and release gate

- Include reviewed, dated terms for accounts, payments or user content. Verify entity, pricing, cancellation and user responsibilities with the owner.
- Test footer destinations, request channels, error codes and tracking choices. Hold release for missing required pages or misleading disclosures.
