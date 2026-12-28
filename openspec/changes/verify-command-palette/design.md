# Verify keyboard command selection

Rendered commands referenced invented function names and focus did not return after dismissal.

## Section research

### 06-build-and-slice-loop/keyboard-shortcuts-and-command-palette.md

- Lines 1–21. Use a single named dialog owner and preserve editing keys. [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [combo](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [single](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html), [shortcuts](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-keyshortcuts).
- Lines 22–45. Validate actual commands and exclude composing keystrokes. [keyboard](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key), [ime](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing).
- Lines 46–89. Keep focus in the editable combobox and update listbox selection. [list](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/), [active](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-activedescendant), [combo](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Lines 90–135. Restore focus and release handlers on unmount. [focus](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus), [modal](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal), [cancel](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/cancel_event), [escape](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/close), [abort](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener), [path](https://developer.mozilla.org/en-US/docs/Web/API/Event/composedPath).
- Lines 136–144. Verify controlled behavior after a React remount. [cleanup](https://react.dev/reference/react/useEffect), [visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html), [play](https://playwright.dev/docs/api/class-keyboard).

### tests/command-palette.test.mjs

- Lines 1–29. Check filtering and modified shortcuts. [test](https://nodejs.org/api/test.html), [keyboard](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key), [ime](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing).

### tests/command-palette.runtime.mjs

- Lines 1–62. Check actual selection, focus return and cancellation in Chromium. [play](https://playwright.dev/docs/api/class-keyboard), [assert](https://playwright.dev/docs/test-assertions), [combo](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

### package.json

- Lines 61–61. Include the five new offline suites. [test](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–96. Verify all five published guide paths. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## External boundary

Synthetic controls tested locally. No hosted or screen reader verification.
