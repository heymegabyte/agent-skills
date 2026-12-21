## Context

Codex owns this change at 7ae4f811. Post Vision revision 8b076c1 registers two GET callbacks behind an inactive feature gate. The Worker name and routes are in wrangler.jsonc. The registered endpoints match [Google](https://www.better-auth.com/docs/authentication/google) and [GitHub](https://www.better-auth.com/docs/authentication/github) for Better Auth's default base path.

## Goals / Non-Goals

Prevent accidental cross-property writes or testing the wrong endpoint. Preserve legacy flows for unrelated Workers. This helper cannot attest a live sync, operator identity, login or deployment. Do not replace the shared authentication implementation.

## Decisions

Use the canonical product hostname, aliases and local [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) as independent stop signals. Resolve physical directories and check ancestors through the nearest Wrangler project so an override or renamed checkout cannot hide a literal target. Match complete names, including mixed case. A configuration read error must stop provisioning. Content matches are conservative, including comments. Never read .env or broker files for discovery.

Only checklist can succeed for this property. Print the two canonical callbacks and the dedicated property handoff. The other commands fail before consuming standard input or contacting any provider. Existing [native sync](https://infisical.com/docs/integrations/secret-syncs/cloudflare-workers) owns delivery. Skip manual writes and probes. Keep the old 302 check for legacy routes.

## Risks / Trade-offs

A literal guard cannot identify every generated configuration, escaped spelling or external routing override. It is a safety check for the deployed configuration, never authorization. Roll back the scoped diff before updating an adapter. Keep the property on native sync.

## Verification

Test current and renamed project roots, nested workspaces, aliases, ambiguous overrides, configuration errors and unrelated controls. Use isolated fake tools, empty homes and no provider access. Recheck live source paths and callbacks independently. Bound the change to the helper, rules, tests and this OpenSpec.

Revalidated against d2137ee1 and 76f72129 with the real 8b076c1 checkout and fake provider commands. The guide and rejection checks do not establish provider delivery or authorize activation.
