# Reference article acceptance and rejection examples (`L10–L11`)

Use these as test expectations. Neither sample supplies a provider receipt, measured article length or release decision.

## 1. OKLCH article acceptance plan

- **Slug**: `architecting-perceptual-design-tokens-oklch-w3c-dtcg`
- **Title**. *Architecting Perceptual Design Tokens with OKLCH, DTCG 2025.10 and Multi-Theme Contrast*
- **Substantive Editorial Word Count**: **2,480+ words** (excluding tables, code, captions, and bibliography).
- **Brief**. Retrieve a fresh live or valid cached capture for `oklch design tokens`. Record region, language, volume, difficulty, intent and timestamp. Leave unknown values unset.
- **Claims**. Test six primary assertions against the DTCG 2025.10 color report, CSS Color 4, WCAG 2.2 and reproducible benchmark results. Cite each at the point of use. Record benchmark inputs and versions.
- **12 Substantive Visual Placements**:
  - Five illustrations (`E01`, `E03`, `E06`, `E11`, `E24`), one authentic capture (`E04`) and a live swatch (`E21`)
  - Deterministic `FiniteChart` (`E13`) with SVG hatch patterns and companion data table
  - Sortable `ComparisonTable` (`E19`) comparing sRGB Hex, HSL, CIE Lab, and OKLCH
  - Interactive `CalculatorBlock` (`E20`) using WCAG relative luminance. Test black on white at 21:1 and identical colors at 1:1. Report OKLCH lightness differences separately.
  - Multi-step `SequenceSteps` (`E07`) and `ProgressiveDisclosure` (`E28`)
- **Acceptance**. Require all 12 checks on the candidate revision, the matching review digests and the authorized release receipt before reporting a successful publication.

## 2. Rejection diagnostics

Introduce each defect separately into a passing candidate and require the corresponding rejection. Also test combined defects. The JSON illustrates expected diagnostics.

```json
{
  "reasonForRejection": [
    "check #2 (substantive_word_count): 412 substantive words (< 2,000 minimum)",
    "check #3 (dataforseo_freshness): keywordBrief.isFixture === true (fixture metrics cannot satisfy production gate)",
    "check #4 (citation_claim_integrity): Numerical claim 'OKLCH reduces bundle size by 73%' has no EvidenceReference or CitationNode",
    "check #6 (editorial_writing_quality): Contains banned AI slop words ('delve', 'revolutionize', 'seamless') and duplicate padded paragraphs",
    "check #11 (review_policy_compliance): ReviewRecord contentHash does not match current ArticleRevision.contentHash"
  ]
}
```
