## Evidence and decisions

- [GPT Image 2 modalities](https://developers.openai.com/api/docs/models/gpt-image-2) and [evaluation practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices) distinguish generation from evaluation. Pair review with failing controls and human calibration.
- The shipped `scripts/visual-review.py` defines six capture sizes, nullable visual assertions and the score range. Internal review follows `rules/agent-provider-policy.md`. A score cannot establish usability.
- [Playwright locators](https://playwright.dev/docs/locators), [comparisons](https://playwright.dev/docs/test-snapshots), [accessibility testing](https://playwright.dev/docs/accessibility-testing) and [agents](https://playwright.dev/docs/test-agents) guide regression and repair steps.
- Stagehand v3 [observe](https://docs.stagehand.dev/v3/basics/observe), [act](https://docs.stagehand.dev/v3/basics/act) and [extract](https://docs.stagehand.dev/v3/basics/extract) separate candidate discovery, execution and structured extraction. Require confirmation of the intended outcome.
- Apply [WAI image decisions](https://www.w3.org/WAI/tutorials/images/decision-tree/) at placement. Check [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) against measured usage.
- [INP thresholds](https://web.dev/articles/inp) clarify that the project ceiling includes 200 ms.

## Verification

Inspect all affected source guides and reject outdated reviewer names, prompt-only screenshot placeholders, duplicate actions, and unsupported cost guarantees. Validate links and run the example against known good and bad records. No provider or browser session is needed for these documentation checks.
