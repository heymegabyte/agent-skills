## Design

- Decode a supplied sRGB raster with [pngjs](https://github.com/pngjs/pngjs) and use [Culori](https://culorijs.org/api/) for CIEDE2000. Require bounded PNG dimensions and ignore fully transparent pixels. The three heaviest 4-bit RGB bins represent dominant clusters.
- Preserve the existing score thresholds for pairwise comparisons. Require both local inputs and a complete [Codex structured result](https://developers.openai.com/codex/noninteractive/). Ignore old unverified caches.
- The [image generation model](https://developers.openai.com/api/docs/models/gpt-image-2) cannot supply a written review. Verify actionable instructions in source and packaged files.
- Keep [Playwright baselines](https://playwright.dev/docs/test-snapshots) separate from [accessibility testing](https://playwright.dev/docs/accessibility-testing). Distinguish measured contrast and target size from visual impressions.

## Verification

Use generated PNG fixtures, synthetic HTML, a local CLI double, negative controls for missing inputs and malformed reviews, catalog checks and package replay. No paid provider calls.
