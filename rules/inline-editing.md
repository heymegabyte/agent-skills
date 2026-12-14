---
priority: 3
pack: "design"
triggers: ["inline editing", "inline edit", "edit in place", "editable cell"]
---

# Inline Editing (seamless, dialog-free) — priority rule

**Origin:** Brian, 2026-10-06 (gitl.ink). Standing requirement for EVERY editable value in EVERY app. Destructive-feeling actions that GitHub gates behind modals (rename repo, edit description, change visibility label, etc.) must instead be **inline, zero-friction, zero-layout-shift** edits.

## The invariant: the input is INVISIBLE until focused

Read state and edit state must be **pixel-identical in layout**. The user clicks edit and the *same text* becomes editable in place — no jump, no resize, no reflow, no modal.

- The `<input>`/`[contenteditable]` inherits the EXACT same `font`, `font-size`, `font-weight`, `letter-spacing`, `line-height`, `color`, `padding`, `margin`, `height`, and `background` as the static text it replaces.
- Use a transparent background and zero border. Keep a visible keyboard focus indicator in every editable state.
- Width matches the text: size the input to its content (`field-sizing: content` where supported, else a hidden-mirror-span or `size`/ch width synced to the value). No full-width inputs that reflow the row.
- Measure the static element's box (`getBoundingClientRect`) and reproduce it exactly — this is the gate: screenshot read vs edit state, they must be indistinguishable except for the caret + subtle focus affordance.

## The controls: edit → (check, X), same footprint

- Static state: value + a single **edit (pencil) icon** button adjacent to it (reveal on row hover/focus; always reachable by keyboard).
- Click edit → text becomes the focused, text-selected input AND the pencil is replaced **in place** by two buttons: **✓ confirm** and **✗ cancel**, each the SAME size as the pencil was (the control cluster must not change width → no row reflow).
- Focus moves to the input, full value selected (so typing replaces, or the user clicks to position caret).
- Use a visible focus outline with sufficient contrast. Outlines preserve layout. Reserve both button slots before editing and check focus remains visible in forced colors.

## Interaction contract

- **Confirm** with ✓ or Enter in single-line inputs. Preserve Enter for newlines in textareas. On failure retain the draft, restore the saved display and announce the error.
- **Cancel** with ✗ or Escape and restore the previous value. Moving focus to a control within the editor must never discard a draft.
- **Validation** stays inline. Associate a visible reason with the field using `aria-describedby` and mark it `aria-invalid`. Keep the editor open.
- Reversible edits can use undo. Irreversible changes require an explicit review and confirmation before submission.
- **A11y:** the edit trigger is a real `<button aria-label="Edit {field}">`; the input gets an accessible name; ✓/✗ are buttons with labels; announce success/failure via a live region. Full keyboard path: Tab to pencil → Enter → type → Enter/Esc.
- **Undo** must restore a previous value when offered. Only offer it for reversible actions.

## Reuse

Build ONE `<InlineEdit>` primitive (text, textarea, select, number variants) and use it everywhere — table cells, detail panels, titles, tags. It owns: measure→swap→focus-select→commit/cancel→optimistic+undo. Never hand-roll per field. Ship with a Playwright spec asserting zero layout shift (compare `getBoundingClientRect` read vs edit) + the full keyboard path.
