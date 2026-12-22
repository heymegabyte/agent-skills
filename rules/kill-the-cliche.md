---
last_reviewed: 2026-11-11
superseded_by: null
name: "kill-the-cliche"
priority: 2
pack: "design"
triggers:
  - "design"
  - "landing page"
  - "hero"
  - "placeholder"
---

# Kill the Cliché — Never Ship the Generic Default

Give each screen a specific purpose, recognizable identity and useful next action. Preserve familiar control names, focus behavior and navigation conventions.

## The clichés to kill on sight

- Replace aspirational filler with an outcome a reader can verify. Remove lorem ipsum, sample testimonials and invented usage numbers.
- Choose imagery that explains the service. Avoid unrelated stock heroes and placeholder portraits presented as real people.
- Use the product's type scale, spacing and color tokens. Reject decorative treatments that compete with the primary action.

## The rule

- Compose from `@theme.tools/ui` and adapt hierarchy, tone and spacing. Keep useful browser defaults such as keyboard focus and high-contrast behavior.
- Make loading, empty, success and failure states actionable. Provide status text alongside progress indicators and an appropriate recovery path.
- Keep conventional patterns when they improve recognition. Remove gratuitous motion and honor reduced motion preferences.

## Review

- Compare the first screen, task flow and recovery states at desktop and mobile sizes. Use representative content, long labels and keyboard navigation.
- Reject changes that conceal instructions or delay feedback. Record what improved and carry reusable changes back to [[gorgeous-by-default]].
