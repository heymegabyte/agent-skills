---
name: aesthetic-quality-lexicon
description: "Translate aesthetic requests into specific design choices and review them against use, accessibility and rendered evidence."
triggers:
  - beautiful
  - gorgeous
  - stunning
  - breathtaking
  - cinematic
  - premium
  - luxurious
  - sophisticated
  - polished
  - immersive
  - "world class"
  - "award winning"
  - "portfolio quality"
  - "make it look better"
  - "make this impressive"
  - "art direction"
  - "creative direction"
  - "future forward"
  - "next generation"
  - wow
  - awe
priority: 2
---

# Aesthetic Quality Lexicon

Use the brief and audience from [[09-brand-and-content-system]] to choose one or two qualities. Describe what a visitor should notice or accomplish, then choose the simplest change that supports it. A screenshot can establish alignment. It cannot establish trust, delight or task success.

## 1 · Positive vocabulary → observable properties

### Composition & hierarchy

*coherent · harmonious · editorial · architectural · balanced · precise · intentional · refined*

- Give the main task a clear starting point. Group related controls with spacing and alignment. Check that the [reading sequence](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html) still makes sense when columns stack.
- Try a dense view and a sparse one. Repeat structures where comparison helps. Remove a panel if its heading or border competes with the information inside.

### Typography

*typographic · exquisite · immaculate · expressive · meticulous*

- Choose display and reading sizes for the intended distance. Try 45–75ch for prose and adjust for language, typeface and device. Use tabular numerals for aligned figures. Test long names and unbroken strings.
- Treat [balanced wrapping](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap) as an enhancement. Check fallback wrapping, multilingual glyph coverage, line height and punctuation before tightening letter spacing.
- A [swap strategy](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display) can change line breaks. Compare the fallback and final font at the same width, [measure layout shift](https://web.dev/articles/optimize-cls) and match font metrics where needed.

### Material, light & depth

*material · tactile · dimensional · luminous · atmospheric · sculptural · rich · layered · textural*

- Use light direction, edge detail and elevation to separate layers. Test a translucent overlay against both the brightest and darkest content it may cover. Inspect gradients on target displays before adding texture.
- Keep essential boundaries visible with shadows removed. Check [forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) and provide other cues for status, selection and error.

### Motion (defer to [[11-motion-and-interaction-system]] for the token system)

*kinetic · fluid · alive · responsive · crafted*

- Use shared timing and easing tokens for feedback and continuity. Start feedback immediately. Test interrupting, reversing and repeating the action while a request is pending.
- Honor [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) with a direct state change. Retain progress and completion cues. Provide [pause, stop or hide controls](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) for qualifying movement and auto-updates.

### Media & imagery (defer to [[12-media-orchestration]])

*photographic · cinematic · striking · bespoke*

- Align crops, light and color treatment across views. Check rights, provenance and actual subject matter. Keep key details visible when the container narrows. Reserve dimensions and test a failed download.
- Describe meaningful content. Name [functional images](https://www.w3.org/WAI/tutorials/images/functional/) by action. Use `alt=""` for [decorative images](https://www.w3.org/WAI/tutorials/images/decorative/). Provide [captions and media alternatives](https://www.w3.org/WAI/media/av/) appropriate to the content.

### Emotional & positioning effect

*memorable · distinctive · original · signature · iconic · emotionally resonant · magnetic ·
dramatic · elegant · effortless · inevitable · delightful · surprising*

- State the intended reaction before showing the design. Ask [representative users](https://www.w3.org/WAI/test-evaluate/involving-users/) what stood out and what they would do next without suggesting an answer.
- Compare recall with the intended message. Label a reviewer’s impression as such and record conflicting feedback.

### Studio-grade shorthands (quality bar, not a style)

*stunning · gorgeous · breathtaking · premium · luxurious · flagship-quality · showpiece ·
award-caliber · museum-grade · studio-grade · production-grade · world-class · obsessively finished ·
portfolio-defining · future-forward · post-2030-grade*

Treat these as aspirations. Replace each with a visible criterion and a task. For example, a polished booking flow preserves entered details after a conflict and focuses the available alternatives. Avoid claims about awards or future capabilities without evidence.

## 2 · Operational definitions

### Cinematic

Frame one subject, use light to guide attention and pace the transition to the next decision. Pause on the first frame. Can a visitor recognize the subject and reach the action before playback?

### Premium

Use precise type, intentional spacing, coherent imagery and careful feedback. Compare the main view with loading, empty, permission denied and recovery states. Check that a failed action keeps the visitor's work.

### Sophisticated

Make complex information navigable. Put common actions in reach and reveal advanced settings with clear labels. Have a keyboard user complete a task and undo it without losing context.

### Immersive

Preserve a sense of location across changes of view. Offer explicit entry and exit for sound or full screen. Test returning from detail to the same item, focus and scroll position with motion disabled.

### Future-forward

Choose an adaptive, voice, collaborative or AI feature only when it improves the task. Compare time, corrections and control with the existing flow. Test permission denial, unsupported devices, cancellation and cleanup. Let users inspect and reverse consequential suggestions.

## 3 · Anti-lexicon

Use critique terms to start an investigation. Check the suspected cause before changing a working pattern.

| Reviewer impression | Evidence to seek | Change to try |
| --- | --- | --- |
| Generic or template-like | Replacing the name leaves an equally plausible competitor page | Lead with a distinctive product example |
| Flat or timid | People miss the next action | Clarify the label and increase local emphasis |
| Overcrowded or over-designed | Competing highlights pull attention from the task | Reduce emphasis on secondary choices |
| Gimmicky or noisy | Particles or reveals obscure text or delay input | Remove the effect and compare task completion |
| Excessive glass or gradients | Contrast fails as the background changes | Try an opaque text surface |
| Card wall or repetitive bento | Separate panels make related values harder to compare | Try a list or table with aligned units |
| Uniform centering or rounding | Equal styling hides differences in function | Group by purpose and preserve consistent tokens |
| Fake premium or uncanny | Decorative cues substitute for evidence or imagery misrepresents the offer | Use verified examples and accurate captions |
| Sloppy or inconsistent | Crops, baselines or button states drift between routes | Fix the shared component and compare consumers |

## 4 · Using the lexicon in practice

1. Record the goal, intended audience, baseline build, route, content, theme, browser and viewport. Change one decision and repeat the same task. Preserve screenshots and interaction evidence with private data removed.
2. Test [reflow at 320 CSS pixels](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) except where two-dimensional layout is necessary. Check [200% text resizing](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) and long translations.
3. Apply [text spacing overrides](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) together where applicable. Test 1.5 line height, 2em after paragraphs, 0.12em letter spacing and 0.16em word spacing without clipping or lost controls.
4. Check [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) of at least 4.5:1 for normal and 3:1 for large text. Check [essential non-text cues](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) at 3:1 against adjacent colors and convey status beyond color.
5. Exercise keyboard, touch and pointer paths. Check [visible focus](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html), [obstruction by sticky layers](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) and [target size and spacing](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
6. Simulate slow delivery and failure. Check disabled controls, validation, retry and [announced status changes](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html). Record what changed, which tests failed and what still needs user research. Aesthetic preference cannot waive an accessibility failure.
