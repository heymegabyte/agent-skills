## Review evidence

- [GPT Image 2](https://developers.openai.com/api/docs/models/gpt-image-2) and the [generation guide](https://developers.openai.com/api/docs/guides/image-generation/) cover image creation. Check current provider limits before requesting output.
- [Image understanding](https://developers.openai.com/api/docs/guides/images-vision/) has precision limits. Use [sharp statistics](https://sharp.pixelplumbing.com/api-input/) for measured candidates and [alpha channels](https://sharp.pixelplumbing.com/api-channel/) for transparency checks.
- Attach local [Playwright captures](https://playwright.dev/docs/screenshots) with the [CLI image flag](https://developers.openai.com/codex/cli/reference/) and validate [structured output](https://developers.openai.com/codex/noninteractive/) before scoring.
- Apply the [WAI image decision tree](https://www.w3.org/WAI/tutorials/images/decision-tree/) in each page context. Check [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) separately from a qualitative score.
