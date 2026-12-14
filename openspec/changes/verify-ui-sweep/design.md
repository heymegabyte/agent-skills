# Verify intentional UI actions

The prior sweep clicked unrelated controls and treated a successful click as proof of behavior.

## Section research

### 07-quality-and-verification/ui-completeness-sweep.md

- Lines 1–19. Inventory named journeys and use a tracked source scan only for leads. [best](https://playwright.dev/docs/best-practices), [isolated](https://playwright.dev/docs/browser-contexts), [git](https://git-scm.com/docs/git-grep).
- Lines 20–35. Use exact role and name matches with an explicit availability contract. [locators](https://playwright.dev/docs/locators), [enabled](https://playwright.dev/docs/actionability), [disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled).
- Lines 36–51. Check image purpose and require an observable status transition. [alt](https://www.w3.org/WAI/tutorials/images/decision-tree/), [decode](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode), [assert](https://playwright.dev/docs/test-assertions).
- Lines 52–58. Exercise keyboard, focus, input corrections and asynchronous states independently. [roles](https://www.w3.org/WAI/ARIA/apg/patterns/button/), [forms](https://www.w3.org/WAI/tutorials/forms/notifications/), [labels](https://www.w3.org/WAI/tutorials/forms/labels/), [status](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [network](https://playwright.dev/docs/network).
- Lines 59–69. Tie visual findings to real viewports and keep negative controls. [screens](https://playwright.dev/docs/screenshots), [emulate](https://playwright.dev/docs/emulation), [best](https://playwright.dev/docs/best-practices).

### tests/ui-sweep.test.mjs

- Lines 1–37. Test scoped activation and distinguish empty alternatives from missing attributes. [node](https://nodejs.org/api/test.html), [enabled](https://playwright.dev/docs/actionability), [alt](https://www.w3.org/WAI/tutorials/images/decision-tree/).

### tests/ui-sweep.runtime.mjs

- Lines 1–26. Reject a no-op click in Chromium and verify the working details control. [locators](https://playwright.dev/docs/locators), [enabled](https://playwright.dev/docs/actionability), [assert](https://playwright.dev/docs/test-assertions).

### package.json

- Lines 61–61. Register six offline suites. [node](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–97. Require the six distributed guides. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## External boundary

Local controls demonstrate the contract. The consumer still needs representative product journeys and visual review.
