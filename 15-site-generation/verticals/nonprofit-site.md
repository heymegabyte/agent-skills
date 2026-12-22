---
name: nonprofit-site
description: Directive playbook for 501(c)(3) nonprofits, soup kitchens, shelters, churches, mission orgs.
when_to_use: When the business is a 501(c)(3), religious institution, NGO, community service org, or any tax-exempt mission-driven entity.
---

# Nonprofit Site Skill

## Goal

Drive recurring donations, volunteer sign-ups, and program awareness. Trust + transparency are load-bearing — every dollar claim cited, every photo real.

## Above the fold (mandatory)

- Mission statement in ONE sentence ("We serve hot meals to anyone hungry in Newark.")
- Primary CTA: `Donate` (largest, accent color)
- Secondary CTAs: `Volunteer` + `Get Help`
- Show dated, cited impact figures. Update live counters only from verified records.
- Use permission-cleared photos. Protect vulnerable people and confidential locations.

## Required pages (24-route nonprofit floor)

- `/` home
- `/about`, `/mission`, `/history`, `/team`, `/board`
- `/services` (programs the org runs)
- `/donate` + `/donate/{campaign}` + `/ways-to-give` + `/planned-giving`
- `/volunteer` + `/volunteer/{role}`
- `/financials` + `/annual-report` + `/transparency`
- `/news` + `/press` + `/blog`
- `/partners` + `/sponsors`
- `/contact` + `/locations`
- `/parish-toolkit` (church-affiliated only)
- `/get-help` + `/eligibility` + `/intake`

## Donation rules

- Use Stripe Payment Element and eligible Link methods per [payment policy](../../rules/payments.md). Use Square only on explicit request.
- Preset tiers: $10/$25/$50/$100/$250/$1000 + custom
- Offer monthly giving as an explicit choice with amount, renewal schedule and cancellation instructions.
- Toggle: `In honor of` / `In memory of`
- Explain which public acknowledgments anonymity suppresses and what payment records remain private.
- Show estimated outcomes only with dated cost evidence and clear assumptions.
- Verify signed Stripe events against the gift and successful payment before sending a receipt through SES. Deduplicate by payment and record refunds. Test delayed payment, retry and renewal.
- Separate acknowledgments from opt-in campaigns. Follow [IRS acknowledgment guidance](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments) where applicable.

## Trust scaffolding (mandatory)

- Link the current public filing where applicable. Verify US eligibility through [IRS records](https://www.irs.gov/charities-non-profits/tax-exempt-organization-search) or appropriate documentation.
- Display only current badges authorized by their issuers.
- Board roster with photos + bios (real people only)
- Label financials audited only when supported by the corresponding audit report.
- Funding-source breakdown pie chart on `/financials`
- Year-over-year program impact numbers, each cited per APA per citations rule

## Schema (JSON-LD per route)

- Use `NGO` for a qualifying organization. Publish verified, visible identifiers only.
- Do not create a local business or disclose private service locations solely to populate markup.
- `Organization` with `founder`, `foundingDate`, `numberOfEmployees`
- `Person` per board member with `jobTitle`, `sameAs` (LinkedIn)
- `DonateAction` on every donate route
- `Event` for every fundraiser
- Use the appropriate article subtype for the actual post.

## Demographic i18n (auto-fire per i18n-by-demographics rule)

- Pull ACS B16001 against the service area
- Every language ≥10% community share gets a full `/{locale}/*` mirror
- Calculate shares using the same ACS geography, year and age-five-and-over denominator. Check language groups against community evidence. Never infer language from ethnicity.
- Follow provider policy for translations. Obtain qualified review for intake, eligibility and gift terms.

## Anti-patterns

- Cite impact figures to current program records or reports.
- Never AI-generate historical timeline photos (timeline-authenticity rule)
- Never use stock photo of "generic volunteer hands" — use the org's real volunteers
- Never gate the donate page behind a wall of text — donation MUST be 1 click from home
- An EIN alone cannot establish deductibility. Verify eligibility and any goods or services received before making claims.
