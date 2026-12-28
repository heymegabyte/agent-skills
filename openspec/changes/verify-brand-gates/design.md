# Brand checks and section evidence

## Decisions

Use the existing palette validator, a single social guide and measurable rendered checks. The repository includes no universal set of named validators for editorial accuracy or consent. Review those outcomes in each consumer. The examples model opaque sRGB surfaces only. Local review thresholds for hash distance and similarity require independent evidence.

## Research

### 09-brand-and-content-system/build-breaking-rules.md

- Lines 1–12. Test metadata names the actual coverage. [Node tests](https://nodejs.org/api/test.html).
- Lines 13–18. Use reproducible browser evidence. [Playwright visual comparison](https://playwright.dev/docs/test-snapshots).
- Lines 19–23. Keep current X artwork with verified labels. [X toolkit](https://about.x.com/en/who-we-are/brand-toolkit), [Functional images](https://www.w3.org/WAI/tutorials/images/functional/).
- Lines 24–29. Separate local small-text policy and conformance. [Contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [Contrast enhanced](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html).
- Lines 30–36. Preserve authorized mark variants and alpha. [Logo restrictions](https://github.com/logos), [Sharp channels](https://sharp.pixelplumbing.com/api-channel/).
- Lines 37–42. Measure the final backdrop across states. [Contrast measurement](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [CSS Color](https://www.w3.org/TR/css-color-4/).
- Lines 43–46. Check institutional claims and connections. [Endorsement guidance](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking).
- Lines 47–52. Emphasize one primary choice and preserve visible words. [Button hierarchy](https://design-system.service.gov.uk/components/button/), [Label in name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html).
- Lines 53–58. Verify attribution, disclosures and citation semantics. [FTC guidance](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking), [HTML cite](https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-cite-element).
- Lines 59–62. Warn before opening another context. [WAI G201](https://www.w3.org/WAI/WCAG22/Techniques/general/G201).
- Lines 63–66. Validate represented content and eligibility. [Structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Lines 67–70. Verify the physical branch. [LocalBusiness](https://schema.org/LocalBusiness).
- Lines 71–74. Verify public identity and affiliations. [Person](https://schema.org/Person).
- Lines 75–78. Distinguish recommended article properties from requirements. [Article data](https://developers.google.com/search/docs/appearance/structured-data/article).
- Lines 79–84. Pair claims with verifiable references. [APA reference list](https://owl.purdue.edu/owl/research_and_citation/apa_style/apa_formatting_and_style_guide/reference_list_basic_rules.html).
- Lines 85–91. Test network behavior, withdrawal and opt-outs separately. [Consent behavior](https://developers.google.com/tag-platform/security/concepts/consent-mode), [CNIL withdrawal](https://www.cnil.fr/fr/cnil-direct/question/cookies-est-il-possible-de-finalement-refuser-les-cookies-dun-site-web-apres), [California opt-outs](https://oag.ca.gov/privacy/ccpa).
- Lines 92–95. Compare matching environments. [Snapshot baselines](https://playwright.dev/docs/test-snapshots).
- Lines 96–99. Retain independent provenance and rights evidence. [License scope](https://creativecommons.org/share-your-work/cclicenses/), [Image comparisons](https://playwright.dev/docs/test-snapshots).
- Lines 100–103. Wait for font loading before checking rendered text. [Font readiness](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/ready).
- Lines 104–110. Keep measured color difference separate from text contrast. [CSS Color 4](https://www.w3.org/TR/css-color-4/), [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Lines 111–114. Define similarity using sets. [Jaccard score](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.jaccard_score.html).
- Lines 115–118. Verify migrations at destination URLs. [Site moves](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).
- Lines 119–122. Treat similarity as a review aid. [Cosine similarity](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html).
- Lines 123–126. Verify reuse permission and responsive media. [License terms](https://creativecommons.org/share-your-work/cclicenses/), [Picture selection](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture).
- Lines 127–129. Compare like token roles with units and evidence. [DTCG interchange format](https://www.designtokens.org/tr/2025.10/format/).

### 12-media-orchestration/social-brand-hex.md

- Lines 1–6. Scope the guide to approved artwork. [GitHub brand](https://github.com/logos).
- Lines 7–10. Reuse accessible link patterns. [Functional images](https://www.w3.org/WAI/tutorials/images/functional/).
- Lines 11–17. Parse destinations and compare approved accounts. [URL components](https://nodejs.org/api/url.html), [X toolkit](https://about.x.com/en/who-we-are/brand-toolkit).
- Lines 18–23. Use current provider assets and check restrictions. [GitHub logo](https://github.com/logos), [TikTok design](https://developers.tiktok.com/doc/getting-started-design-guidelines/), [Instagram kit](https://about.meta.com/brand/resources/instagram/instagram-brand/).
- Lines 24–34. Measure ordinary text and interactive foregrounds. [Enhanced contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html).
- Lines 35–57. Keep focus visible even with user color overrides. [Focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html), [Forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors).
- Lines 58–62. Preserve contextual accessible names. [Label in name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html), [Linked images](https://www.w3.org/WAI/tutorials/images/functional/).
- Lines 63–68. Check interaction and contrast independently. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- Lines 69–71. Review alternate artwork against backing. [X toolkit](https://about.x.com/en/who-we-are/brand-toolkit), [Contrast exceptions](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

### 15-site-generation/build-breaking-rules.md

- Lines 379–390. Check identity and [headshot rights](https://www.copyright.gov/engage/photographers/) or use initials or text. Match full name, role, applicable department, verified credentials and public email approval against the source and [Person fields](https://schema.org/Person). Preserve the bio’s factual meaning and compare visible details with [profile markup](https://developers.google.com/search/docs/appearance/structured-data/profile-page). The 50–120 word target and badge styling are local choices. Confirm profile authorization, [ORCID display](https://info.orcid.org/guidelines-on-the-display-of-orcid-ids-in-publications/) and [accessible link names](https://www.w3.org/WAI/tutorials/images/functional/).

### tests/brand-gates.test.mjs

- Lines 1–8. Use built-in tests with module-relative fixtures. [Node test runner](https://nodejs.org/api/test.html), [URL handling](https://nodejs.org/api/url.html).
- Lines 9–24. Compute sRGB relative luminance and contrast. [Contrast ratio](https://www.w3.org/TR/WCAG22/).
- Lines 25–41. Check both token sets and failing combinations. [Enhanced contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html), [Focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html).
- Lines 42–53. Prevent modification instructions and missing interactive states. [GitHub artwork](https://github.com/logos), [Forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors).
- Lines 54–69. Guard consent and source evidence checks. [California opt-outs](https://oag.ca.gov/privacy/ccpa), [Consent behavior](https://developers.google.com/tag-platform/security/concepts/consent-mode).
- Lines 70–76. Prevent contradictory profile instructions. [Functional images](https://www.w3.org/WAI/tutorials/images/functional/).
