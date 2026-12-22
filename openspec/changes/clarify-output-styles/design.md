# Communication boundaries

## Decisions

- Keep names, descriptions and plugin membership unchanged. The architecture map renders those fields.
- Use [Claude Code output style metadata](https://code.claude.com/docs/en/output-styles) for all four files. The shorter prompt lacks the engineering section and ignores this setting.
- Match concise status reports to the verified outcomes rule. Keep the requested response format ahead of default copy targets.
- Use [review examples](https://google.github.io/eng-practices/review/reviewer/comments.html) with reproducible evidence and explicit scope.
- Separate [R2 access errors](https://developers.cloudflare.com/r2/api/error-codes/) from provisioning and [release identity](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/) from availability.

## Verification

- Compare frontmatter to the Git baseline, check the architecture map and run core guidance tests.
- Inspect each scenario against the actual response patterns. Static checks cannot guarantee model behavior in every client.
