# Skill packs

A pack groups skill, rule and helper files that ship together. Its name can also select skills and rules in the local router.

## Editing a pack

- Use one `.yml` file per pack. The lowercase hyphenated `name` must equal its filename stem.
- Supply a one-line `description` and finish with a nonempty `members` block. Write one plain ID per line with two spaces, a hyphen and one space.
- Use a numbered category directory with a `SKILL.md`, a `rules/<slug>` Markdown file or an extensionless `bin/<command>` ID that resolves to one file.
- Each member occurs once per pack. Every numbered category and rule must appear in at least one pack. A declared `pack` must include its owner.
- Run `npm run validate:packs` and `npm run check:catalog` from the repository root. Release validation requires Python 3.9+ with PyYAML 6.
- Review any rule used by three or more packs. Record intentional overlap in `.validate-packs-ignore` with the rule slug and exact pack names. Any membership change reopens review.

## Pack list

- **core** — common policies, foundational skills and release checks
- **frontend** — React 19, Vite and shared theme.tools UI
- **angular** — authorized maintenance of existing Angular applications
- **backend** — Cloudflare Workers, Hono and D1
- **testing** — Playwright, Vitest and visual checks
- **design** — visual design, motion and accessibility
- **ai** — agent contracts and evaluations
- **content** — copy, brand and citations
- **media** — image, video and audio production
- **research** — web research and competitive analysis
- **payments** — Stripe and explicitly requested Square integrations
- **ecommerce** — Medusa.js storefronts
- **compliance** — data subject rights and regulatory requirements
- **security** — browser and application policy
- **polish** — product and interface review
- **infra** — infrastructure, authorization and deployment
- **platform** — shared Cloudflare capabilities and cross-project contracts
- **website-build** — site creation and rebuild workflows
- **reference** — incident and finding archives

## How the local router selects content

- [The router](../bin/skill-router.py) selects priority-one entries individually. Project fingerprints select entries through path matches.
- Named packs use whole words. Both `website-build` and `website build` select that pack. The word `email` does not select `ai`.
- Triggered members can bring in siblings from website-build, angular, ecommerce, payments, ai, testing and media.
- Command helpers ship in the package and stay outside the prompt. The router ranks candidates by reason and applies a token budget.
