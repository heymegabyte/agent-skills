# Review evidence

Reviewed December 12, 2026. Coverage includes every section of the two accessibility guides under 07 and the accessibility portions of the six related files below. Unrelated sections remain outside this change.

| Sections | Evidence and decision |
| --- | --- |
| Gate automated audit and deploy checklist, worksheet automated gate, Lighthouse and evidence, 25-quality-performance/SKILL.md quality gates | [Playwright](https://playwright.dev/docs/accessibility-testing), [axe API](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md) and [Lighthouse scoring](https://developer.chrome.com/docs/lighthouse/accessibility/scoring) support keeping rule violations, incomplete checks, scores and manual results separate. |
| Gate focus styling, HTML, keyboard and screen reader checks, worksheet manual checklist | Use [skip links](https://www.w3.org/WAI/WCAG22/Techniques/general/G1), [modal focus management](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [form notifications](https://www.w3.org/WAI/tutorials/forms/notifications/) and [forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors) to test navigation and feedback. |
| Both guides' criteria, _kernel/standards.md and rules/code-style.md | [WCAG 2.2 additions](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/), [minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) and [focus appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html) distinguish house targets from levels and exceptions. |
| Gate reduced motion, 22-visual-experience/SKILL.md motion, imagery and contrast, 15-site-generation/domain-features.md interaction examples and rules/code-style.md scroll effects | [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion), [scroll timeline support](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-timeline), [images](https://www.w3.org/WAI/tutorials/images/), [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [slider guidance](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) inform fallback and interaction checks. |
| Gate ADA landscape, worksheet deadlines, rules/always.md, rules/code-style.md and _kernel/standards.md legal summaries | [DOJ](https://www.ada.gov/resources/2024-03-08-web-rule/), [HHS](https://www.hhs.gov/press-room/hhs-extends-mobile-and-web-accessibility-deadline.html) and [EU Directive 2019/882](https://eur-lex.europa.eu/eli/dir/2019/882/oj/eng) have distinct scopes and dates. |

## Verification

- Extracted the gate's TypeScript, CSS and HTML into an isolated local fixture with a paused hero video. Strict TypeScript compilation passed.
- Playwright with Chromium passed six viewport tests and one reduced-motion check. An unnamed button introduced locally produced the expected axe `button-name` failure at 375 pixels.
- The paused video fixture tests the assertion only. Live playback, screen readers, product journeys and legal applicability require separate review.
- Strict OpenSpec validation and scoped Git whitespace checks passed.
