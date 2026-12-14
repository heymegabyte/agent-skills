# Separate the checker from service defaults

## Decision

The shell helper reads assignments from local files. Blank assignments in a copied example can replace settings already supplied by the project. Keep every placeholder inert until a contributor selects it. The checker remains authoritative for presence requirements, while the provider and delivery rules govern runtime defaults.

The example preserves the checker’s legacy Cloudflare, Clerk and Resend requirements. Selecting a service or passing the presence check establishes no account access. Vendor documentation supplies service context. Local aliases come from the existing example and repository policy.

## Section research

### .env.example

- Lines 1–8. Distinguish example syntax, local ignore policy, project subscriptions and presence-only checking. [nodejs.org](https://nodejs.org/api/environment_variables.html), [git-scm.com](https://git-scm.com/docs/gitignore), [developers.openai.com](https://developers.openai.com/codex/auth/), [code.claude.com](https://code.claude.com/docs/en/authentication).
- Lines 9–14. Document the existing check separately from scoped automation. [developers.cloudflare.com](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).
- Lines 15–18. Preserve throughput and repository integration names. [api-docs.deepseek.com](https://api-docs.deepseek.com/), [docs.github.com](https://docs.github.com/en/rest).
- Lines 19–23. Separate legacy checker membership from project delivery defaults and logo generation. [resend.com](https://resend.com/docs/introduction), [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/Welcome.html), [listmonk.app](https://listmonk.app/docs/), [developer.ideogram.ai](https://developer.ideogram.ai/).
- Lines 24–28. Separate runtime events from release automation. [docs.sentry.io](https://docs.sentry.io/platforms/javascript/guides/cloudflare/), [docs.sentry.io](https://docs.sentry.io/product/releases/).
- Lines 29–33. Avoid a preselected ingestion region and distinguish the container ID. [posthog.com](https://posthog.com/docs/api), [developers.google.com](https://developers.google.com/tag-platform/tag-manager/web).
- Lines 34–39. Document both warning-only providers and Worker runtime isolation. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/), [developers.openai.com](https://developers.openai.com/codex/auth/), [code.claude.com](https://code.claude.com/docs/en/authentication).
- Lines 40–44. Keep legacy mode membership distinct from the new project default. [clerk.com](https://clerk.com/docs/guides/development/clerk-environment-variables), [better-auth.com](https://www.better-auth.com/docs/installation).
- Lines 45–49. Distinguish endpoint verification from payments API settings. [docs.stripe.com](https://docs.stripe.com/keys), [docs.stripe.com](https://docs.stripe.com/webhooks).
- Lines 50–54. Keep event, signing and connection settings distinct. [inngest.com](https://www.inngest.com/docs/reference/python/overview/env-vars), [neon.com](https://neon.com/docs/connect/connect-from-any-app).
- Lines 55–59. Restore the second stock image catalog required by the checker. [pexels.com](https://www.pexels.com/api/), [pixabay.com](https://pixabay.com/api/docs/).
- Lines 60–64. Represent mapping and place data separately. [developers.google.com](https://developers.google.com/maps/documentation/javascript/overview), [developers.google.com](https://developers.google.com/maps/documentation/places/web-service/overview).
- Lines 65–70. Reference the shared payment group once and keep the default mode empty. [docs.stripe.com](https://docs.stripe.com/keys), [docs.stripe.com](https://docs.stripe.com/webhooks), [nodejs.org](https://nodejs.org/api/environment_variables.html).
- Lines 71–76. Keep scoped automation separate from legacy checks. [developers.cloudflare.com](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).
- Lines 77–83. Preserve project-specific storage and video settings. [developers.cloudflare.com](https://developers.cloudflare.com/r2/api/s3/tokens/), [developers.cloudflare.com](https://developers.cloudflare.com/stream/).
- Lines 84–88. Keep management settings separate from ingestion and analytics measurement. [posthog.com](https://posthog.com/docs/api), [support.google.com](https://support.google.com/analytics/answer/12270356).
- Lines 89–94. Identify optional app settings without changing gate membership. [better-auth.com](https://www.better-auth.com/docs/installation), [clerk.com](https://clerk.com/docs/guides/development/clerk-environment-variables), [docs.stripe.com](https://docs.stripe.com/keys).
- Lines 95–98. Project policy supplies VoiceKit names. External account availability and origin were not verified. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 99–105. Keep local media adapter aliases grouped by service. [docs.fal.ai](https://docs.fal.ai/), [recraft.ai](https://www.recraft.ai/docs), [replicate.com](https://replicate.com/docs).
- Lines 106–110. Avoid assumptions about currently enabled models. [docs.dev.runwayml.com](https://docs.dev.runwayml.com/), [docs.lumalabs.ai](https://docs.lumalabs.ai/docs), [platform.stability.ai](https://platform.stability.ai/docs/api-reference).
- Lines 111–120. Separate presenter identifiers from media transformation settings. [docs.heygen.com](https://docs.heygen.com/), [docs.synthesia.io](https://docs.synthesia.io/), [docs.tavus.io](https://docs.tavus.io/), [cloudinary.com](https://cloudinary.com/documentation).
- Lines 121–125. Retain optional research integrations without claiming availability. [docs.firecrawl.dev](https://docs.firecrawl.dev/), [docs.tavily.com](https://docs.tavily.com/), [docs.perplexity.ai](https://docs.perplexity.ai/).
- Lines 126–131. Flag the documented retirement of the search API. [developers.google.com](https://developers.google.com/custom-search/v1/overview).
- Lines 132–139. Separate application inference from internal orchestration. [ai.google.dev](https://ai.google.dev/gemini-api/docs/api-key), [console.groq.com](https://console.groq.com/docs/overview), [docs.cohere.com](https://docs.cohere.com/), [docs.mistral.ai](https://docs.mistral.ai/), [docs.together.ai](https://docs.together.ai/).
- Lines 140–143. Distinguish the widget from server verification. [developers.cloudflare.com](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
- Lines 144–155. Keep messaging settings optional and grouped by integration. [docs.slack.dev](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/), [docs.discord.com](https://docs.discord.com/developers/resources/webhook), [twilio.com](https://www.twilio.com/docs/messaging).
- Lines 156–164. Preserve application identifiers without assuming publishing permissions. [docs.x.com](https://docs.x.com/), [reddit.com](https://www.reddit.com/dev/api/), [developers.google.com](https://developers.google.com/youtube/v3), [developers.facebook.com](https://developers.facebook.com/docs/graph-api/), [developers.pinterest.com](https://developers.pinterest.com/docs/api/v5/).
- Lines 165–171. Document region selection and legacy email adapters. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/Welcome.html), [docs.aws.amazon.com](https://docs.aws.amazon.com/sdkref/latest/guide/environment-variables.html), [twilio.com](https://www.twilio.com/docs/sendgrid), [postmarkapp.com](https://postmarkapp.com/developer).
- Lines 172–178. Keep distribution and workflow fields scoped to integrations. [podcasters.apple.com](https://podcasters.apple.com/support), [developers.notion.com](https://developers.notion.com/), [docs.n8n.io](https://docs.n8n.io/api/), [help.zapier.com](https://help.zapier.com/hc/en-us/articles/8496083355661-How-to-get-started-with-Webhooks-by-Zapier).
- Lines 179–183. Preserve optional device settings. [picovoice.ai](https://picovoice.ai/docs/eagle/), [docs.omi.me](https://docs.omi.me/).
- Lines 184–189. Use project-specific source control settings. [docs.github.com](https://docs.github.com/en/rest), [docs.gitlab.com](https://docs.gitlab.com/user/profile/personal_access_tokens/).
- Lines 190–196. Distinguish local runtime conventions from build metadata. [playwright.dev](https://playwright.dev/docs/test-configuration), [docs.sentry.io](https://docs.sentry.io/product/releases/), [developers.cloudflare.com](https://developers.cloudflare.com/pages/configuration/build-configuration/), [nodejs.org](https://nodejs.org/api/environment_variables.html).

### tests/environment-example.test.mjs

- Lines 1–10. Read only tracked text via module-relative URLs. [nodejs.org](https://nodejs.org/api/fs.html), [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 11–20. Reject duplicate headings before collecting placeholders. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 21–29. Compare each declared checker group independently and enforce uniqueness. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 30–46. Match all named modes and the shared Stripe subset without running the shell helper. [docs.stripe.com](https://docs.stripe.com/keys), [docs.stripe.com](https://docs.stripe.com/webhooks), [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 47–52. Check both dotenv parsing and a comment-only invariant. [nodejs.org](https://nodejs.org/api/environment_variables.html), [nodejs.org](https://nodejs.org/api/util.html).
- Lines 53–58. Exercise missing and duplicate placeholders as negative controls. [nodejs.org](https://nodejs.org/api/test.html), [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 59–69. Verify internal routing, project settings and current service defaults. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/), [code.claude.com](https://code.claude.com/docs/en/authentication), [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/Welcome.html), [better-auth.com](https://www.better-auth.com/docs/installation).
