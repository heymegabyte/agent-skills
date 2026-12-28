## Decisions

- Use explicit [subagent tool lists](https://code.claude.com/docs/en/sub-agents) and verify the portable declaration agrees. Provider policy and actual host permissions remain controlling.
- Keep commercial approval separate from [forecasting](https://www.finops.org/framework/capabilities/forecasting/). Distinguish billable, included and unavailable usage.
- Link current [Cloudflare rates](https://developers.cloudflare.com/workers/platform/pricing/) by meter. Do not maintain an undated second rate card.
- Regenerate the agent index after all contributing owners finish. Review the generated diff for unrelated changes.

## Verification

Test tool declarations, execution boundaries and provider source links. Parse all profiles and aliases, verify the architecture projection and run the full catalog suite. No live infrastructure or payment operations are needed.
