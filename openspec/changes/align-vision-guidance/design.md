## Decisions

The [image model](https://developers.openai.com/api/docs/models/gpt-image-2) generates images. Use the [CLI image option](https://developers.openai.com/codex/cli/reference/) with [structured output](https://developers.openai.com/codex/noninteractive/) for subscription review. Follow `rules/agent-provider-policy.md` for billing and client boundaries.

- Compare [screenshots](https://playwright.dev/docs/test-snapshots) under matching render conditions.
- Supplement [automated accessibility tests](https://playwright.dev/docs/accessibility-testing) with manual checks.
- Use [measured contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and verify coordinates because [visual reasoning has spatial limits](https://developers.openai.com/api/docs/guides/images-vision).
- Verify the selected references with a negative check for generator-as-judge wording, direct provider calls and invented scoring charges. Validate links, frontmatter and OpenSpec.
