# Protect visual references

The previous workflow applied one threshold to every route, ignored declared masks, used fixed delays and let automatic review accept a regression. Use the built-in screenshot matcher with explicit update policy, isolated viewports and a fixture-specific readiness check.

## Section research

### 07-quality-and-verification/visual-regression.md

- Lines 1–16. Choose the comparison from the review surface and avoid unsupported savings claims. [snapshots](https://playwright.dev/docs/test-snapshots), [percy](https://www.browserstack.com/docs/percy/integrate/playwright), [chromatic](https://www.chromatic.com/docs/playwright/), [pixel](https://github.com/mapbox/pixelmatch).
- Lines 17–22. Keep the renderer stable and check interaction and accessibility separately. [environment](https://playwright.dev/docs/browsers), [snapshots](https://playwright.dev/docs/test-snapshots), [a11y](https://playwright.dev/docs/accessibility-testing).
- Lines 23–52. Declare six named environments before page creation and disable automatic reference updates. [projects](https://playwright.dev/docs/test-projects), [options](https://playwright.dev/docs/test-use-options), [config](https://playwright.dev/docs/api/class-testconfig).
- Lines 53–63. Reject unexpected responses and wait for visible content, fonts and displayed images. [navigation](https://playwright.dev/docs/api/class-page), [locator](https://playwright.dev/docs/locators), [assertions](https://playwright.dev/docs/test-assertions), [font](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/ready), [decode](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode).
- Lines 64–75. Separate viewport and full-page checks with a strict count budget. [matcher](https://playwright.dev/docs/api/class-pageassertions), [snapshots](https://playwright.dev/docs/test-snapshots).
- Lines 76–94. Share an executable configuration and register the test with Playwright. [config](https://playwright.dev/docs/api/class-testconfig), [test](https://playwright.dev/docs/api/class-test).
- Lines 95–108. Run without updates and distinguish sensitivity, pixel budget, masking and trace inspection. [cli](https://playwright.dev/docs/test-cli), [matcher](https://playwright.dev/docs/api/class-pageassertions), [trace](https://playwright.dev/docs/trace-viewer), [pixel](https://github.com/mapbox/pixelmatch).
- Lines 109–117. Restrict candidate generation and review the references before rerunning. [cli](https://playwright.dev/docs/test-cli), [snapshots](https://playwright.dev/docs/test-snapshots), [config](https://playwright.dev/docs/api/class-testconfig).

### tests/visual-baselines.test.mjs

- Lines 1–34. Load the exact module, verify six viewport names and require read-only verification. [runner](https://nodejs.org/api/test.html), [config](https://playwright.dev/docs/api/class-testconfig), [projects](https://playwright.dev/docs/test-projects).
- Lines 35–70. Track the order and options of readiness and image assertions with a local double. [assertions](https://playwright.dev/docs/test-assertions), [matcher](https://playwright.dev/docs/api/class-pageassertions).
- Lines 71–83. Exclude rejected responses and unexpected destinations. [navigation](https://playwright.dev/docs/api/class-page), [matcher](https://playwright.dev/docs/api/class-pageassertions).
- Lines 84–100. Require two distinct comparisons after readiness and stop on media failure. [decode](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode), [matcher](https://playwright.dev/docs/api/class-pageassertions).

## External boundary

Local Playwright Test 1.66.0 used a Chromium headless shell from the local browser cache with an explicit executable override. A loopback fixture yielded twelve references across six sizes. A missing reference and a deliberate background change failed verification with the reference set unchanged. Production pages, cross-browser coverage and hosted reviews remain outside the fixture.
