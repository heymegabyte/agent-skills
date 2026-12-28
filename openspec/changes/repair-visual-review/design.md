## Decision

Use a single read-only, ephemeral Codex review per screenshot in a temporary directory. Force ChatGPT authentication and pass the image as a file. Keep image generation separate. Reject malformed results, empty summaries and invalid scores. Accept unknown accessibility findings when measurements are unavailable.

## Verification

Use synthetic screenshots with fake Playwright and Codex processes to exercise the real subscription wrapper, arguments, file handling, JSON validation, batch thresholds and error paths. No provider request or deployment is required.

## References

- [Codex automation](https://developers.openai.com/codex/noninteractive/) and [authentication configuration](https://developers.openai.com/codex/config-reference/)
- [Playwright screenshots](https://playwright.dev/docs/screenshots) and [GPT Image 2 outputs](https://developers.openai.com/api/docs/models/gpt-image-2)
