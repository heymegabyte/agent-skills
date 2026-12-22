---
last_reviewed: 2026-12-21
superseded_by: null
name: "copy-writing"
priority: 2
pack: "content"
triggers:
  - "copy"
  - "headline"
  - "cta"
  - "anti-slop"
paths:
  - "org:website_build"
---

# Copy Rules

Write sharp, punchy, Flesch ≥60 copy with action-verb CTAs, servant framing, and zero AI-slop across all marketing and UI surfaces.

## Voice

- Sharp. Punchy. Irreverent. No bullshit.
- Flesch ≥60 for English marketing copy. Use native-language review elsewhere. Active voice. Action-verb CTAs.
- Servant framing. Aim to cut 50% without losing material disclosures.
- No "Welcome to / Discover / Unleash / leverage".

## Length limits

- **Hero** — 4-8 words
- **Taglines** — 3-5 words
- **Description** — 100-160 chars (HARD LIMIT)
- **Sentences** — 15-20 words
- **Paragraphs** — 2 max
- Numbers: specific.

## Human voice (anti-slop)

Instructional/technical prose (skills, rules, docs) gets the same slop-removal discipline. Canonical: ``skill-authoring-contract`` § Human voice; `[[micro-test-instruction-wording]]` proves wording binds.

- One sharp engineer's voice. No throat-clearing, no "it's worth noting". Fragments beat full sentences when they read clean. Cut every word that survives its own deletion.
- No emoji-as-decoration, no hype adjectives, no restating the heading in the first bullet, no "in today's fast-paced world" / "unlock the power of" / "seamlessly integrate".

## Banned words (grep before ship, replace with concrete)

```
limitless, revolutionize, game-changing, cutting-edge, next-generation,
world-class, best-in-class, turnkey, synergy, disrupt, seamless,
robust, scalable, leverage, utilize, facilitate, innovative, state-of-the-art,
paradigm, holistic, harness, foster, bolster, spearhead, delve, tapestry,
landscape, ecosystem, streamline, cornerstone, pivotal, myriad,
plethora, supercharge, unleash, boundless
```

- `transform | unlock | empower | redefine | reimagine | elevate | transcend` — allowed only when literally accurate; banned as filler hype.
- Replace with specific, concrete language: "Our innovative platform" → "Export a report as CSV."

## Banned unsourced authority signals

- Replace with cited concrete number `(Author, Year)` OR delete. See `citations.md`.

```
studies show, research suggests, most users, industry-leading, trusted by,
proven, widely-recognized, leading provider, cutting-edge research,
recent studies, experts agree, countless, numerous, many, some, often,
typically, generally
```

## Microcopy

- **Errors** — helpful + specific. "Check your email for next steps." Avoid revealing whether an account exists on public sign-in flows.
- **Empty states** — actionable. "No projects yet. Create your first →".
- **Loading** — announce progress accessibly. Show counts only when measured.
- **Success** — confirm a durable outcome before offering the next step. "Saved. View dashboard →".

## pSEO copy

- 5 page types: integration | comparison | use-case | template | location
- Each gets unique H1 + meta desc + 2 paragraphs.
- Require unique user value, such as supported integrations, verified local coverage or specific instructions. Merge or omit pages differing only by keywords or word order.

## GEO / AI search

- Answer the query directly in under 40 words when practical. Use 40–60 word summaries where useful. These are editorial preferences.
- Use FAQPage only for visible, genuine FAQs. Match structured facts to visible content and verify author identity, dates and affiliations.
- Follow [Google’s AI guidance](https://developers.google.com/search/docs/appearance/ai-features). Never guarantee citations or visibility from formatting.

## Sourced facts (tiered by surface)

- **Long-form** (blog, research, `/about`, `/financials`, `/annual-report`, `/press`) — every quantitative claim MUST cite APA 7th inline `(Author, Year)` + reference list. Build gate applies.
- **Marketing** (hero, CTA, landing H1/H2, feature cards, pricing tiles — routes: `/`, `/pricing`, `/features`, `/services/*`, `/c/*`, `/products/*`) — claims must be true; link to `/sources` or `/about` instead of inline APA. Build gate exempts these surfaces.
- Banned-phrase replacement applies everywhere.
- See `citations.md` for full mandate + build gate.

## Contact

- `hey@megabyte.space`
- Footer CTA: "Let's Talk." See 09-brand skill.

## Historical timeline imagery

- Real, primary-sourced photographs only.
- NEVER DALL·E / GPT Image / Midjourney / Ideogram / Stable Diffusion / generic stock next to dated events.
- Source from Wikimedia Commons, Library of Congress, NPGallery, NPS, NYPL Digital, state historical societies, institution archives, or in-repo Squarespace mirrors.
- After ≥3 deep searches with no real image: NO photo — typographic year-card only.
- Blank > fake. Full: `timeline-authenticity.md`.

## Production-review copy gate (pre-ship sweep)

Inspect built pages, rendered states and translations. Reject unresolved placeholders. Review candidate matches in context to distinguish examples, citations and legitimate names.

- `\[[A-Z][A-Za-z ]{2,40}\]` bracket placeholders ("[Executive Director Name]", "[Insert Title]", "[Your Name]")
- `TODO` / `FIXME` / `XXX` / `PLACEHOLDER` / `TBD` in user-visible strings
- `Lorem ipsum`
- "John Doe" / "Jane Doe"
- "company.com" / "example.com"
- Any `\$\d{4,}` figure flagged PLACEHOLDER in source comments but rendered as real
- Fabricated person names where source had `// TODO: confirm w/ X`
- "[date]" / "[YYYY]" / "[month]" tokens
- Any `???` / `xxx` / `tk` (journalism "to come")

Use a consumer build check such as `validate-production-copy.mjs`. Include route and location in failures, redact personal data and check runtime content separately. Require a failing fixture before relying on the gate.

### Per-figure rule

Financial numbers carry `_status: 'audited' | 'estimated' | 'placeholder'` tag in source.

- `audited` — ships to public pages.
- `estimated` — ships with visible "estimate pending audit" pill.
- `placeholder` — blocks build.

### Person names

Confirm identity and role using one of the following. Public employment records cannot establish permission to publish a quote.

1. A public LinkedIn
2. An institutional staff page
3. A press release
4. Explicit parish/institution confirmation logged in `_confirmations.json`

Otherwise slot stays blank ("Executive Director" w/ no name) or omitted. Blank > faked.

### Fabricated-people build gate (DETERMINISTIC — ship in every people-bearing site)

- Integrate `validate-no-fabricated-people.mjs` in the consuming project’s check and build steps. Require negative controls for named objects, quote maps, dynamic records and structured reviews.
- Inspect rendered output and structured data alongside source. Verify directory roles independently from testimonials.
- Match each testimonial to a specific `_confirmations.json` record under `confirmed_voices` covering speaker, exact quote, permitted channels and current permission. A name alone cannot authorize other quotes.
- Keep releases and private details outside public artifacts. Withhold unconfirmed or revoked endorsements and disclose material relationships clearly.

- **Reference incident (njsk.org, 2026-06):** invented testimonials shipped to prod across 3 surfaces. All used `First L.` personas + first-person quotes + `Person`/`Review` JSON-LD. Fix = remove people, reframe to cited patterns. Reference impl: `scripts/validate-no-fabricated-people.mjs` + `_confirmations.json`.
