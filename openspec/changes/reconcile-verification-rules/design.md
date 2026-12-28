## Decisions

- Use the six canonical widths from the shared standards and keep supplemental reflow and desktop cases. [Playwright emulation](https://playwright.dev/docs/emulation) reports a viewport independently of the physical device.
- Reproduce failures with local tests before implementation. Exercise real journeys on the identified release using isolated [browser accounts](https://playwright.dev/docs/auth) and synthetic data.
- Preserve the raw HTML gate while recognizing [JavaScript rendering](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Treat local editorial limits as project requirements.
- Keep [manual accessibility evaluation](https://www.w3.org/WAI/test-evaluate/) separate from scanner results and avoid unsupported conformance claims.

## Verification

Run focused role checks, route and manifest tests, validate the 62 numbered checks, and confirm the seven documents share the same evidence boundaries. Exercise negative controls on temporary input only.
