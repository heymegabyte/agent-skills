---
name: "source-fidelity-loop"
description: "Source-vs-rebuild visual fidelity loop. Capture source homepage, capture rebuild homepage, Codex review scores logo+colors+typography+hero against source, fixer regenerates on fail. Prevents brand drift on rebuilds."
updated: "2026-12-14"
---

# Source-Fidelity Loop

Every rebuild MUST visually mirror the source brand: same logo, colors, typography, hero structure. "Improvement" means motion+layout+performance — NEVER substituting brand identity.

The lonemountainglobal Poppins+Hind regression and njsk.org burgundy-loss both shipped as "passing" because no gate compared rebuild→source. This loop closes that gap.

> For internal review, follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md). Use approved generation tools for new images. Check current pricing before allocating any generation spend.

## Phase 1: Capture Source Screenshot (`_source_screenshot.png`)

Before generation starts, Worker captures source-domain homepage. Three capture paths in priority order:

1. **Live source URL** — `@cloudflare/puppeteer` headless Chrome at viewport 1280×800, `full-page=false`, REAL_UA mandatory (see rules/fetch-defaults.md). Preferred when source resolves 200.
2. **Wayback Machine snapshot** — `https://web.archive.org/web/2YYY/https://source.tld` resolves to nearest crawl, screenshot via puppeteer. Needed when source is gone, paywalled, behind Bot Fight, or rebuild is replacing defunct property.
3. **Operator-supplied screenshot upload** to R2 at `sites/{slug}/_source_screenshot.png`. Last resort for owner-provided brand decks where no public source exists.

**Output**:

- `_source_screenshot.png` saved to build dir + R2 archive at `sites/{slug}/build-context/_source_screenshot.png` (versioned)
- Measure palette values from pixels and check fonts against computed styles. Record evidence in `_brand.json`.
- `_brand.json.fonts.heading` + `.fonts.body` + `.primary` + `.secondary` become the authority — generation prompts MUST receive them and build MUST honor them

For greenfield work, record that no source exists and omit comparison. For rebuilds, an unavailable reference is a blocking evidence gap. Obtain an authorized capture before comparing.

## Phase 2: Capture Rebuild Screenshot (`_rebuild_screenshot.png`)

Capture the candidate homepage at the identical viewport (1280×800, `fullPage: false`) after verifying the expected release and content.

- Run AFTER all media generation completes — early capture catches placeholder gray boxes + produces false fidelity failures
- Use the configured browser against the approved release URL and match the source capture settings.
- Set reduced motion before navigation. Wait for fonts, media and expected content before capture.
- Then `page.screenshot({ fullPage: false, type: 'png' })`

**Output**:

- `_rebuild_screenshot.png` saved alongside `_source_screenshot.png` in build dir
- Re-capture on every rebuild iteration (do NOT cache — comparison must reflect latest deploy)
- Provide both local PNG files with equal pixel dimensions. Keep the release identifier and hashes with the evidence.

## Phase 3: Independent fidelity score (`validate-source-fidelity.mjs`)

Run `node 15-site-generation/validate-source-fidelity.mjs "$BUILD_DIR"` after installing dependencies with `npm ci` in the skills checkout. Use approved non-sensitive screenshots. The helper supplies both PNGs to the subscription CLI, source first. Each file must be at most 32 MiB and 16,777,216 pixels. Measure brand colors separately.

A valid report includes all seven fields. For example:

```json
{
  "logo_match": true,
  "color_match": 9,
  "typography_match": 8,
  "hero_structure": 9,
  "overall_fidelity": 9,
  "missing_elements": [],
  "notes": "Both headers use the same logo and dark wordmark. The candidate title wraps one line earlier."
}
```

- Require a matching logo, no missing elements, three component scores ≥7 and an overall score ≥8 on a 0–10 scale. This comparison is separate from the ≥9/10 visual quality gate.
- Save the report with the capture hashes. Missing inputs, failed CLI calls, invalid reports and unmet thresholds exit 1. Never accept a cached verdict.

## Phase 4: Fixer Loop (max 3 iterations)

Read the reported evidence and scores. If there is no valid report, restore the inputs or reviewer first. For missing elements, check the source and restore the omitted content. Review proposed changes and repeat with a fresh capture.

### `logo_match=false`

- Re-run skill 12 logo extraction from source (favicon → about page → header SVG → Wayback header)
- NEVER auto-generate via Ideogram unless source logo genuinely unrecoverable
- If Ideogram fallback fires, log `_brand.json.warnings[].logo_synthesized=true` so operator knows

### `color_match<7`

- Recompute palette values from the source pixels. Cross-check against the logo and computed styles.
- Overwrite `_brand.json.primary`/`secondary`/`accent`
- Regenerate `tokens.css` + Tailwind config, redeploy
- **Common cause**: build prompt guessed "burgundy" when source was actually crimson `#A81F32` — exact hex matters, not category

### `typography_match<7`

- Cross-check `_brand.json.fonts.heading`/`body` against fonts actually loaded in `_rebuild_screenshot.png` (Computed Style via puppeteer `getComputedStyle(document.querySelector('h1')).fontFamily`)
- If fonts on disk match `_brand.json` but rebuild loading different stack, issue is missing `<link>` preload or Tailwind theme override — fix font preload + theme
- If the font inventory is wrong, verify the loaded typefaces in browser developer tools. Screenshots alone cannot prove font identity.

### `hero_structure<7`

- Regenerate hero block
- Provide reviewed hero spec from source (image-on-right vs image-on-left vs full-bleed-photo vs gradient-only, headline length, CTA count) to build prompt
- **Common drift**: source had photo background + dark scrim + 4-word headline; rebuild produced gradient + 12-word headline + 2 CTAs

### `overall_fidelity<8` with sub-scores all ≥7

- Typically means cumulative drift (each axis "close enough" but gestalt is off)
- Trigger one full hero re-render with `_source_screenshot.png` passed as few-shot reference image to GPT Image 2 (skill 12 image-generation supports image-conditioning)

After each fix, recapture the candidate and rerun `validate-source-fidelity.mjs`. After three unsuccessful iterations, escalate with a side-by-side comparison in `_source_fidelity_report.html`.

## Phase 5: Escalation (iteration 4)

Generate `_source_fidelity_report.html` with:

- Source screenshot + latest rebuild screenshot side-by-side at 100%, 50%, 25% scales
- Per-axis scores from each iteration (showing trajectory)
- Codex review `notes` field per iteration
- Raw `_brand.json` + extracted-from-source palette + extracted-from-rebuild palette
- Suggested manual interventions (top 3)

Email to operator via Resend (skill 13 notifications) with subject `Source-fidelity gate failed after 3 attempts: {slug}`. Build state moves from `building` → `error` with `audit_logs.reason='source_fidelity_3x_fail'`. Site stays unpublished — better unshipped than shipped wrong.

## Anti-patterns (***NEVER***)

- **Skipping the loop because "the rebuild looks better than the source"** — Improvement is bonus; fidelity is the contract. Owner agreed to a rebuild of THEIR brand, not your taste. Operator can manually approve a deviation post-fact, but AI never decides unilaterally.
- **Auto-generating a logo when source logo extraction fails on first try** — Try favicon → about page → header SVG → Wayback header → R2 archive of prior crawls before Ideogram fallback. Synthetic logos drift from original signature shape and ship as "passing" because Codex review is more forgiving than a human owner.
- **Caching `_rebuild_screenshot.png` across deploys** — Screenshot MUST be re-captured after every deploy or cache lies. Cache `_source_screenshot.png` aggressively (source rarely changes); re-capture rebuild every iteration.
- **Treating sub-scores ≥7 as "good enough" when overall<8** — If gestalt is off, fix the gestalt — usually hero re-render with image-conditioning, not piecemeal tweaks.

## Canonical Incidents This Gate Prevents

- **lonemountainglobal (2026-04)** — Source used Poppins (heading) + Hind (body) — both Google Fonts. Build prompt guessed Inter (default Tailwind stack), passed all OTHER validators because Inter loaded fine and contrast was AAA. Owner immediately spotted substitution. **Fix**: `_brand.json.fonts` extraction via screenshot review; `validate-source-fidelity.mjs` flags `typography_match<7` when extracted-rebuild stack ≠ `_brand.json.fonts`.
- **njsk.org (2026-03)** — Source brand burgundy `#7B1F2F`. Build prompt category-inferred "non-profit warm earth tones" → produced muddy maroon `#923B3B` + tan `#C4A57B`. All other gates passed. Owner reaction: "this isn't our brand at all." **Fix**: `_brand.json.primary` extracted from source pixels via screenshot review, never inferred from category. `validate-brand-colors.mjs` (skill 09) cross-checks rendered hex against extracted hex within ΔE2000 ≤ 5; `validate-source-fidelity.mjs` catches gestalt color drift.
- **Generic 2025 portfolio rebuilds** — Hero "improvement" from full-bleed photo + scrim → animated gradient + lottie. Owner: "where's the photo of me?" **Fix**: hero structure score against source — if source has photographic hero, rebuild MUST keep photographic hero (skill 10 hero-system).

## Operator Override

Record intentional changes in the project’s decision log. Include the affected release and owner approval. Example decision metadata follows.

```json
{
  "approved_by": "owner-email@example.com",
  "approved_at": "2026-05-10T14:22:00Z",
  "reason": "Owner approved rebrand — primary color intentionally changed from burgundy to teal",
  "axes_waived": ["color_match", "logo_match"]
}
```

The validator still checks all axes. A file alone cannot waive a failed comparison. For an approved redesign, update the reference contract and rerun the checks against that reference.
