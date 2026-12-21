---
name: "Shared API Pool"
description: "Map integration names to project-scoped credentials, check a required binding safely and verify delivery without exposing values."
updated: "2026-12-21"
---

# Shared API Key Pool

## Rule

Share integration code and naming conventions. Keep credentials scoped to the owner, project, environment and purpose. A catalog entry or a working key grants no authority to activate a service, spend money or send a message.

## Secret discovery

### 1. Identify the dependency

- Start with the feature, typed configuration and deployment manifest. Record its owner, property, project ID, environment, consumer and exact binding name.
- Classify the binding as required, optional or feature-gated. Leave disabled features dormant.
- Follow [secret provisioning](../rules/secret-provisioning.md). Check only the named dependency in the approved broker and at the destination.

### 2. Select the right identity

- **Product** — use the property's dedicated workload identity and environment. Follow [Infisical profile topology](../rules/infisical-profile-topology.md) and [machine identity permissions](https://infisical.com/docs/documentation/platform/identities/machine-identities).
- **Host** — use the enrolled broker for a host tool. Where supported, `get-secret --exists NAME` checks availability without printing a value. A host check cannot verify a product binding.
- **Deployment** — keep release and account administration tokens outside application runtimes. Follow [fleet secret handling](../rules/fleet-secret-handling.md).
- Keep local development separate. Never search sibling projects, browser profiles, CLI sign-in stores or unrelated environment files. Keep values out of logs, prompts, shell traces and Git.

### 3. Reconcile metadata

| Broker | Destination | Action |
| --- | --- | --- |
| Present | Present | Check version or binding metadata and a permitted health result. Preserve the value. |
| Present | Absent | Confirm ownership and authorization before binding the existing secret. |
| Absent | Present | Preserve the live binding and record the recovery gap. |
| Absent | Absent | Follow [secret auto-provisioning](../rules/secret-auto-provisioning.md) for authorized creation. |
| Either status unknown | Any | Resolve wrong accounts, denied access, timeouts or incomplete listings before writes. |

## Available keys by category

These are candidate configuration names, including historical aliases. Confirm the exact names in the consumer. An asterisk denotes a family of names. Public identifiers, publishable keys and secret tokens have different handling requirements.

### AI/ML

- Keep `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` and `GEMINI_API_KEY` for approved product integrations. Use [server-side API calls](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety). Keep interactive agent sessions on their approved subscription authentication.
- Follow [agent provider policy](../rules/agent-provider-policy.md) for internal work. Route routine implementation through OpenCode and DeepSeek. Keep `DEEPSEEK_API_KEY` scoped to its approved consumer.
- For speech, use VoiceKit with `VOICEKIT_API_KEY` and `VOICEKIT_AGENT_ID`. Treat `ELEVENLABS_API_KEY` as a migration reference only. Existing integrations may reference `DEEPGRAM_API_KEY`, `CARTESIA_API_KEY` or `ASSEMBLYAI_API_KEY`.
- Other inference names include `REPLICATE_API_TOKEN`, `MISTRAL_API_KEY`, `CEREBRAS_API_KEY`, `BASETEN_API_KEY`, `GROQ_API_KEY`, `TOGETHER_API_KEY`, `FIREWORKS_AI_API_KEY`, `COHERE_API_KEY` and `PERPLEXITY_API_KEY`.
- Media integrations may also reference `STABILITY_API_KEY`, `FAL_AI_API_KEY`, `LUMA_API_KEY` or `SUNO_API_KEY`.

### Communication

- Treat [Slack webhook URLs](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/) as secrets. Distinguish `SLACK_WEBHOOK_URL`, `SLACK_API_TOKEN`, `SLACK_BOT_USER_OAUTH_TOKEN`, `SLACK_CLIENT_ID` and `SLACK_CLIENT_SECRET`.
- Discord uses project aliases such as `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`. Telegram integrations may use `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_NAME` and `TELEGRAM_RECIPIENT_ID`.
- For Twilio, prefer [restricted keys](https://www.twilio.com/docs/iam/api-keys) where supported. Keep `TWILIO_AUTH_TOKEN` private. Confirm `TWILIO_ACCOUNT_SID` and `TWILIO_FROM_NUMBER` before any authorized send. Other adapters may reference `VONAGE_API_KEY`.

### Cloud/Infra

- Scope [Cloudflare API tokens](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/) to necessary permissions and resources. `CLOUDFLARE_ACCOUNT_ID` selects the account. Keep the quarantined `CLOUDFLARE_API_KEY` and legacy `CLOUDFLARE_EMAIL` out of new flows.
- Keep `CLOUDFLARE_R2_*`, `CLOUDFLARE_TEAMS_*`, `CLOUDFLARE_SSH_API_TOKEN` and `CLOUDFLARE_ORIGIN_CA_KEY` separate from `CLOUDFLARE_API_TOKEN`.
- Prefer [AWS temporary role credentials](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html). Temporary credentials include `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `AWS_SESSION_TOKEN`. Scope `DIGITALOCEAN_ACCESS_TOKEN` independently.

### Media

- Stock, generation and hosting aliases include `PEXELS_API_KEY`, `PIXABAY_API_KEY`, `IDEOGRAM_API_KEY`, `RUNWAY_API_KEY` and `REPLICATE_API_TOKEN`. Check rights before publishing assets.
- For [signed Cloudinary uploads](https://cloudinary.com/documentation/upload_images), sign on the server with `CLOUDINARY_API_SECRET`. Map `CLOUDINARY_API_KEY` and `CLOUDINARY_CLOUD_NAME` separately.

### Social

- Confirm the publishing account, destination and authorization before posting. Protect `POSTIZ_API_KEY`, `DEVTO_API_KEY` and the `TWITTER_API_KEY`, `TWITTER_API_SECRET`, `TWITTER_ACCESS_TOKEN`, `TWITTER_BEARER_TOKEN` and `TWITTER_OAUTH_*` aliases.
- Use [scoped OAuth grants](https://developers.google.com/identity/protocols/oauth2/resources/best-practices) for `FACEBOOK_OAUTH_*`, `PINTEREST_OAUTH_*` and `YOUTUBE_OAUTH_*`. Keep client secrets and refresh tokens server-side.
- Map `REDDIT_APP_ID` and its client secret to the registered app. Avoid collecting login passwords for automation per [OAuth security guidance](https://datatracker.ietf.org/doc/html/rfc9700).

### Payments

- Follow [payment routing](../rules/payments.md). Stripe is the default. Use Square only when requested. `LEMONSQUEEZY_API_KEY` is a historical integration name.
- Expose only `STRIPE_PUBLISHABLE_KEY` to the client. Keep `STRIPE_SECRET_KEY` server-side and use [restricted keys](https://docs.stripe.com/keys) where feasible. Separate sandbox and live bindings.
- Use the endpoint's `STRIPE_WEBHOOK_SECRET` to [verify the raw request body](https://docs.stripe.com/webhooks/signature) before processing events.

### Email

- Follow [email delivery policy](../rules/email-deliverability.md). Verify the [Amazon SES sender identity](https://docs.aws.amazon.com/ses/latest/dg/verify-addresses-and-domains.html) for transactional mail. Use [Listmonk](https://listmonk.app/docs/apis/apis/) through SES for bulk campaigns.
- Reserve `SENDGRID_API_KEY` for approved emergencies. Historical aliases include `RESEND_API_KEY`, `POSTMARK_SERVER_TOKEN`, `LOOPS_API_KEY` and `PLUNK_SECRET_KEY`.

### Search

- `GOOGLE_SEARCH_API_KEY` and `GOOGLE_SEARCH_ID` identify an existing [Custom Search JSON API](https://developers.google.com/custom-search/v1/overview) integration. Google lists January 1, 2027 as the discontinuation date. Plan migration and avoid new dependencies.
- Other project aliases include `SERP_API_KEY`, `TAVILY_API_KEY`, `ALGOLIA_APP_ID`, `ALGOLIA_API_KEY`, `TYPESENSE_API_KEY` and `BROWSERBASE_API_KEY`. Keep administrative keys out of client search.

### Maps/Geo

- Apply application and API restrictions to `GOOGLE_MAPS_API_KEY` per [Google Maps guidance](https://developers.google.com/maps/api-security-best-practices). Select a [Mapbox public token](https://docs.mapbox.com/accounts/guides/tokens/) with minimal scopes for client use of `MAPBOX_ACCESS_TOKEN`.
- Other bindings include `FOURSQUARE_API_KEY`, `LOCATIONIQ_TOKEN` and `OPENWEATHERMAP_API_KEY`. Review location data handling before sending coordinates.

### Dev

- Use a scoped app identity or [fine-grained GitHub token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) where supported. Verify actual grants for `GITHUB_TOKEN`, `GITHUB_GIST_TOKEN`, `GITHUB_READ_TOKEN`, `GITLAB_TOKEN` and `GITLAB_READ_TOKEN`.
- Keep `NPM_TOKEN` and `DOCKERHUB_TOKEN` scoped to the registry and operation. Prefer [trusted publishing](https://docs.npmjs.com/trusted-publishers/) on supported, already authorized publishing infrastructure.

### Domain/DNS

- Verify the domain, account and intended change before using [registrar credentials](https://developer.godaddy.com/getstarted) such as `GODADDY_API_KEY` and its secret or `NAMECHEAP_API_KEY`.
- Keep lookup and link services such as `WHOISXML_API_KEY` and `DUB_API_KEY` separate from [DNS write access](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).

### Self-Hosted

- Separate management credentials from application bindings. Keep `OMI_DEV_KEY`, `OMI_MCP_KEY`, `HASS_TOKEN`, `SUPERMEMORY_TOKEN`, `N8N_API_KEY`, `PLANE_API_KEY` and `NOTION_TOKEN` with their intended services.
- Track [Home Assistant token ownership](https://www.home-assistant.io/docs/authentication/). Use a revocable [WordPress application password](https://developer.wordpress.org/rest-api/using-the-rest-api/authentication/) over HTTPS for `WP_API_PASSWORD` with the intended account.

### Infrastructure/VPN

- Prefer [one-off enrollment](https://tailscale.com/kb/1085/auth-keys) for `TAILSCALE_AUTH_KEY` where appropriate. Keep `NGROK_AUTH_TOKEN`, `NORDVPN_*` and `PROTONVPN_*` in the host scope.
- Reserve `PROXMOX_ROOT_PASSWORD` for authorized administrative recovery. Separate `RESTIC_PASSWORD` from backup storage access. Keep `HISHTORY_USER_SECRET` and `WAKATIME_API_KEY` user-scoped.

## MCP servers with keys

- Check the active client's server inventory and exposed tools. A server name alone establishes neither authentication nor authorization.
- For remote HTTP servers, use the configured [MCP authorization flow](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) and validate token audience. Never relay a token issued for a different service.
- For local stdio tools, pass only approved bindings to the child. Keep CLI subscription credentials within their official clients.

## Self-hosted services

Confirm the service owner, origin and configured route from approved deployment metadata. A [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/) connects an origin. Verify the Access policy separately and scope [service tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) to approved machine clients.

## Integration protocol

1. Confirm the dependency, project and environment. Review scopes, cost, retention and recovery before provisioning.
2. Prefer [Secrets Store bindings](https://developers.cloudflare.com/secrets-store/integrations/workers/) on supported Workers. Read the binding asynchronously. Use [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/) for approved project-specific exceptions.
3. Apply the fleet observability baseline. Verify [PostHog consent controls](https://posthog.com/docs/privacy/data-collection) and [server-side Sentry scrubbing](https://docs.sentry.io/security-legal-pii/scrubbing/). Exclude credentials and private request data.
4. Verify a permitted value-free health result on the intended release. Exercise missing bindings in a disposable environment. Record the feature, identity, environment, result and recovery owner.
5. For confirmed disclosure, stop the leak, notify the owner and follow [incident and rotation guidance](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html). Verify revocation and replacement without logging values.

## Full API catalog

Use the project's typed bindings and current provider documentation to verify names, availability, quotas and pricing. Treat any local catalog as a discovery aid. Record the source and review date for decisions.

## Key discovery order

Declared dependency → owner and environment → broker and destination metadata → authorized binding → health check. If access is uncertain, preserve the current binding, report the affected feature and continue independent work.
