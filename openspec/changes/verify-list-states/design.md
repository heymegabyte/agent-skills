# Test the missing state

The prior example skipped its only assertions when the empty view was absent. The new example treats failure and filtering independently and tests a missing button as a negative control.

## Review by section

### 06-build-and-slice-loop/empty-states-and-loading.md

- Lines 1–22. Choose an action using the confirmed result and available permissions. [empty](https://carbondesignsystem.com/patterns/empty-states-pattern/), [load](https://carbondesignsystem.com/patterns/loading-pattern/).
- Lines 23–53. Ignore out-of-order completions and dispose readers on cleanup. [react](https://react.dev/reference/react/useEffect), [abort](https://developer.mozilla.org/en-US/docs/Web/API/AbortController).
- Lines 54–77. Suppress additional submits in flight and release after rejection. [buttons](https://www.w3.org/WAI/ARIA/apg/patterns/button/), [disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled), [idem](https://www.rfc-editor.org/rfc/rfc9110.html#name-idempotent-methods).
- Lines 78–84. Announce status outside the busy region and preserve focus. [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [busy](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy), [focus](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html), [buttons](https://www.w3.org/WAI/ARIA/apg/patterns/button/).
- Lines 85–99. Reserve layout space and limit optional motion to entry. [load](https://carbondesignsystem.com/patterns/loading-pattern/), [motion](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [reduced](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [style](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@starting-style).
- Lines 100–118. Hold the response explicitly and require a visible named action. [route](https://playwright.dev/docs/network), [locators](https://playwright.dev/docs/locators), [assertions](https://playwright.dev/docs/test-assertions).

### tests/list-states.test.mjs

- Lines 1–24. Exercise each settled state after a pending notification. [node](https://nodejs.org/api/test.html), [empty](https://carbondesignsystem.com/patterns/empty-states-pattern/).
- Lines 25–52. Check stale fulfillment, late rejection, disposal and saving twice. [react](https://react.dev/reference/react/useEffect), [node](https://nodejs.org/api/test.html), [buttons](https://www.w3.org/WAI/ARIA/apg/patterns/button/).

### tests/list-states.runtime.mjs

- Lines 1–54. Render status and controls in Chromium with reduced motion and remove the expected action to prove detection. [locators](https://playwright.dev/docs/locators), [reduced](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

### package.json

- Lines 61–61. Register all five offline suites in catalog checks. [node](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–96. Require the five consumer guides in packed installations. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## External boundary

The fixture uses controlled DOM elements and promises. Real shared components, network behavior and assistive technology require separate checks.
