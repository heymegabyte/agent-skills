## Decisions

- Keep the Claude model alias for native discovery. Check the role before converting the alias to a provider ID. Include sibling links, declared profile names and case variants.
- Reject conflicting agent selectors. Resolve both long argument forms before warmup and delegation. Keep the text route for ordinary profiles.
- Preserve historical pricing assumptions as a snapshot. No current costs, credentials or model availability are inferred from those inputs.
- Use [Claude profile fields](https://code.claude.com/docs/en/sub-agents) and [OpenCode permissions](https://opencode.ai/docs/permissions/) only where supported. A rate limit cannot change authorization.
- Treat evidence of a visual problem separately from [accessibility checks](https://playwright.dev/docs/accessibility-testing). Maintain existing release authority and one owner per change.

## Verification

Run the resolver in a fixture with a fake executable and no provider credentials. Cover aliases, drift, malformed headers and valid text profiles. Confirm real coverage, agent validation, package installation and full catalog gates.
