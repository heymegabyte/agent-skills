# Environment reference and package boundaries

## Evidence and verification

- A synthetic npm package using the repository file list included local settings under bin before the exclusions. The same fixture now retains the TypeScript and Markdown controls without those files.
- The Deno dry run already omitted local dotfiles. Preserve its existing selection rules. Compare the actual fixture inventory with the expected set and also exercise the full repository simulation.
- Git ignores local settings in root and nested directories. The root contributor example remains trackable. Ignore rules do not untrack existing files. The tracked inventory contained only the root example.
- Use `REQUIRE_DENO=1 node --test tests/environment-example.test.mjs tests/local-environment-packaging.test.mjs tests/package-inventory.test.mjs tests/jsr-dry-run.test.mjs`.
- Run `node bin/check-jsr-dry-run.mjs` for the checkout. Neither dry run publishes. Test files contain synthetic values only.
- The checker defines profile membership. Provider documentation supplies context for optional settings. Local names include compatibility aliases. No live provider authorization is implied.

## Section review

### .env.example

- Lines 1–3. Keep the root example commented and copy only needed settings to ignored files. [git-scm.com](https://git-scm.com/docs/gitignore).
- Lines 4–5. Separate the subscription launcher and product authorization. [developers.openai.com](https://developers.openai.com/codex/auth/).
- Lines 6–6. Keep private values outside client-exposed build variables. [vite.dev](https://vite.dev/guide/env-and-mode).
- Lines 7–9. Presence inventories have no login semantics. [nodejs.org](https://nodejs.org/api/environment_variables.html).
- Lines 10–15. Retain the legacy Cloudflare identifiers while recommending scoped tokens for new automation. [developers.cloudflare.com](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).
- Lines 16–18. Keep the implementation provider separate from GitHub integration. [api-docs.deepseek.com](https://api-docs.deepseek.com/).
- Lines 19–20. Distinguish the local delivery policy from the legacy Resend requirement. [docs.aws.amazon.com](https://docs.aws.amazon.com/ses/latest/dg/Welcome.html).
- Lines 21–24. Keep image generation access out of source control. [developer.ideogram.ai](https://developer.ideogram.ai/).
- Lines 25–29. Separate Worker ingestion and release automation credentials. [docs.sentry.io](https://docs.sentry.io/platforms/javascript/guides/cloudflare/).
- Lines 30–30. Choose the PostHog host to match the project region. [posthog.com](https://posthog.com/docs/api).
- Lines 31–35. Distinguish the public GTM identifier from the administrative ID emitted by the provisioner. [developers.google.com](https://developers.google.com/tag-platform/tag-manager/web).
- Lines 36–43. Preserve the four inherited override warnings outside every required profile. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 44–48. Retain existing Clerk requirements while documenting the default for new builds. [www.better-auth.com](https://www.better-auth.com/docs/installation).
- Lines 49–51. Separate public and private payment keys. [docs.stripe.com](https://docs.stripe.com/keys).
- Lines 52–53. Treat the signing secret as endpoint-specific. [docs.stripe.com](https://docs.stripe.com/webhooks).
- Lines 54–56. Keep workflow event submission and signature verification separate. [www.inngest.com](https://www.inngest.com/docs/reference/python/overview/env-vars).
- Lines 57–58. Treat connection strings as private settings. [neon.com](https://neon.com/docs/connect/connect-from-any-app).
- Lines 59–60. Keep the first portfolio image provider in the optional profile. [www.pexels.com](https://www.pexels.com/api/).
- Lines 61–63. Exercise both image catalog names in the checker contract. [pixabay.com](https://pixabay.com/api/docs/).
- Lines 64–65. Document distinct service restrictions for map integrations. [developers.google.com](https://developers.google.com/maps/documentation/javascript/overview).
- Lines 66–68. Keep the separate Places profile entry. [developers.google.com](https://developers.google.com/maps/documentation/places/web-service/overview).
- Lines 69–71. Reuse the payment group without duplicating assignments. [docs.stripe.com](https://docs.stripe.com/keys).
- Lines 72–74. Keep the default mode free of extra required entries. [nodejs.org](https://nodejs.org/api/environment_variables.html).
- Lines 75–80. Do not use the optional scoped token as proof that the legacy profile passes. [developers.cloudflare.com](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).
- Lines 81–85. Separate storage access settings from the public delivery endpoint. [developers.cloudflare.com](https://developers.cloudflare.com/r2/api/s3/tokens/).
- Lines 86–87. Keep the video API token server-side. [developers.cloudflare.com](https://developers.cloudflare.com/stream/).
- Lines 88–90. Distinguish the personal management token from the project ingestion key. [posthog.com](https://posthog.com/docs/api).
- Lines 91–92. Keep measurement and account identifiers separate. [support.google.com](https://support.google.com/analytics/answer/12270356).
- Lines 93–94. Expose the GA4 account selector used when multiple accounts are accessible. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/accounts/list).
- Lines 95–95. Select an independent GTM account by numeric ID. [developers.google.com](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts/list).
- Lines 96–97. Keep GA4 creation preferences optional and outside the legacy gate. [developers.google.com](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/accounts/list).
- Lines 98–100. Document organization and team settings independently of the runtime DSN. [docs.sentry.io](https://docs.sentry.io/product/releases/).
- Lines 101–103. Keep authentication URL and server secret separate. [www.better-auth.com](https://www.better-auth.com/docs/installation).
- Lines 104–104. Keep webhook authentication distinct from the publishable key. [clerk.com](https://clerk.com/docs/guides/development/clerk-environment-variables).
- Lines 105–106. Separate the hosted link setting from the API credential. [docs.stripe.com](https://docs.stripe.com/keys).
- Lines 107–110. Retain project-specific VoiceKit names as Worker configuration. Account access remains untested. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 111–115. Add the fal SDK default name and retain both local aliases. [docs.fal.ai](https://docs.fal.ai/model-apis/authentication).
- Lines 116–116. Preserve the optional Recraft integration. [www.recraft.ai](https://www.recraft.ai/docs).
- Lines 117–119. Keep the Replicate token and historical alias as separate names. [replicate.com](https://replicate.com/docs).
- Lines 120–121. Treat Runway naming as an integration-specific setting. [docs.dev.runwayml.com](https://docs.dev.runwayml.com/).
- Lines 122–122. Keep Luma separate from image processing credentials. [docs.lumalabs.ai](https://docs.lumalabs.ai/docs).
- Lines 123–124. Leave Stability integration opt-in. [platform.stability.ai](https://platform.stability.ai/docs/api-reference).
- Lines 125–128. Distinguish presenter asset identifiers from provider authentication. [docs.heygen.com](https://docs.heygen.com/).
- Lines 129–129. Keep the Synthesia key private. [docs.synthesia.io](https://docs.synthesia.io/).
- Lines 130–130. Keep the Tavus credential separate. [docs.tavus.io](https://docs.tavus.io/).
- Lines 131–134. Separate Cloudinary account selection from signed operations. [cloudinary.com](https://cloudinary.com/documentation).
- Lines 135–136. Keep crawling access under project-specific settings. [docs.firecrawl.dev](https://docs.firecrawl.dev/).
- Lines 137–137. Treat search integration credentials independently. [docs.tavily.com](https://docs.tavily.com/).
- Lines 138–139. Keep optional inference-backed search access out of baseline checks. [docs.perplexity.ai](https://docs.perplexity.ai/).
- Lines 140–145. Existing Custom Search JSON API customers must transition by January 1, 2027. Retain aliases for migration only. [developers.google.com](https://developers.google.com/custom-search/v1/overview).
- Lines 146–148. Google product API settings cannot establish a local CLI session. [ai.google.dev](https://ai.google.dev/gemini-api/docs/api-key).
- Lines 149–149. Keep Groq access optional. [console.groq.com](https://console.groq.com/docs/overview).
- Lines 150–150. Preserve Cohere as an independent integration. [docs.cohere.com](https://docs.cohere.com/).
- Lines 151–151. Retain Mistral configuration without assuming service access. [docs.mistral.ai](https://docs.mistral.ai/).
- Lines 152–153. Keep Together optional. [docs.together.ai](https://docs.together.ai/).
- Lines 154–157. Separate public widget configuration and private server verification. [developers.cloudflare.com](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).
- Lines 158–162. Keep Slack tokens, client identity and private webhook destinations distinct. [docs.slack.dev](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/).
- Lines 163–165. Keep bot credentials and webhook destinations private. [docs.discord.com](https://docs.discord.com/developers/resources/webhook).
- Lines 166–169. Separate account, credential and originating phone number. [www.twilio.com](https://www.twilio.com/docs/messaging).
- Lines 170–172. Keep X application and bearer settings independent. [docs.x.com](https://docs.x.com/).
- Lines 173–173. Treat the Reddit application ID as metadata. [www.reddit.com](https://www.reddit.com/dev/api/).
- Lines 174–175. Distinguish YouTube API and OAuth inputs. [developers.google.com](https://developers.google.com/youtube/v3).
- Lines 176–176. Preserve the Meta application identifier. [developers.facebook.com](https://developers.facebook.com/docs/graph-api/).
- Lines 177–178. Keep the Pinterest identifier optional. [developers.pinterest.com](https://developers.pinterest.com/docs/api/v5/).
- Lines 179–182. Retain region and access settings for the mail provider. [docs.aws.amazon.com](https://docs.aws.amazon.com/sdkref/latest/guide/environment-variables.html).
- Lines 183–184. Include the session token when temporary AWS credentials are used. [docs.aws.amazon.com](https://docs.aws.amazon.com/sdkref/latest/guide/feature-static-credentials.html).
- Lines 185–185. Document the emergency mail provider separately. [www.twilio.com](https://www.twilio.com/docs/sendgrid).
- Lines 186–187. Keep the legacy Postmark token optional. [postmarkapp.com](https://postmarkapp.com/developer).
- Lines 188–190. Separate podcast signing material from its identifier. [podcasters.apple.com](https://podcasters.apple.com/support).
- Lines 191–191. Keep the workspace integration token private. [developers.notion.com](https://developers.notion.com/).
- Lines 192–192. Keep workflow automation credentials optional. [docs.n8n.io](https://docs.n8n.io/api/).
- Lines 193–194. Treat hook URLs as confidential. [help.zapier.com](https://help.zapier.com/hc/en-us/articles/8496083355661-How-to-get-started-with-Webhooks-by-Zapier).
- Lines 195–196. Preserve optional device integration access. [picovoice.ai](https://picovoice.ai/docs/eagle/).
- Lines 197–199. Keep device and MCP settings project-specific. [docs.omi.me](https://docs.omi.me/).
- Lines 200–202. Separate repository reads and gist publication. [docs.github.com](https://docs.github.com/en/rest).
- Lines 203–205. Preserve separate GitLab permission scopes. [docs.gitlab.com](https://docs.gitlab.com/user/profile/personal_access_tokens/).
- Lines 206–208. Treat hook context as an explicit input. Never execute the example. [code.claude.com](https://code.claude.com/docs/en/authentication).
- Lines 209–210. Separate local budget configuration and release metadata. [docs.sentry.io](https://docs.sentry.io/product/releases/).
- Lines 211–212. Preserve build-supplied branch and commit fields. [developers.cloudflare.com](https://developers.cloudflare.com/pages/configuration/build-configuration/).

### .gitignore

- Lines 1–3. Keep generated dependency directories, system files and logs local. [git-scm.com](https://git-scm.com/docs/gitignore).
- Lines 4–8. Exclude Worker development variables and dotenv variants at any depth with a root example exception. [developers.cloudflare.com](https://developers.cloudflare.com/workers/local-development/environment-variables/).
- Lines 9–13. Retain local worktree, task state and interpreter cache exclusions. [git-scm.com](https://git-scm.com/docs/gitignore).
- Lines 14–17. Keep generated indexes and room credentials outside the index. [git-scm.com](https://git-scm.com/docs/gitignore).
- Lines 18–24. Check tracked files independently of local workflow state exclusions. [git-scm.com](https://git-scm.com/docs/git-ls-files).

### package.json

- Lines 251–256. Exclude both exact filenames and suffixed variants from every included directory alongside existing Python cache exclusions. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).

### bin/lib/package-inventory.mjs

- Lines 1–14. Use a NUL-separated tracked inventory where available. [git-scm.com](https://git-scm.com/docs/git-ls-files).
- Lines 15–35. Normalize platform paths and distinguish directory entries from individual required files. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 36–60. Compare npm and JSR identities, export names and selected catalog files. [jsr.io](https://jsr.io/docs/publishing-packages).
- Lines 61–68. Reject unexpected configuration members even when absent from the required set. Avoid printing the sensitive filename. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 69–82. Keep file presence and byte identity checks for required members. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/environment-example.test.mjs

- Lines 1–10. Resolve the checker and example relative to the test file. [nodejs.org](https://nodejs.org/api/esm.html).
- Lines 11–20. Group placeholders by their declared profiles. [nodejs.org](https://nodejs.org/api/environment_variables.html).
- Lines 21–30. Reject populated and ambiguous assignments with line-only diagnostics. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 31–55. Compare exact groups, shared payment names and all five modes. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 56–60. Require parsing the complete reference to produce no assignments. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 61–66. Mutate omissions and duplicates independently. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 67–78. Keep product and subscription guidance distinct. [developers.openai.com](https://developers.openai.com/codex/auth/).
- Lines 79–95. Verify rejected placeholder variants do not surface the sentinel value. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 96–111. Cross-check analytics selectors against the provisioning implementation and retain optional SDK settings. [docs.fal.ai](https://docs.fal.ai/model-apis/authentication).

### tests/local-environment-packaging.test.mjs

- Lines 1–10. Import the actual validators and establish the synthetic name inventory. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 11–33. Use disposable directories and bounded child processes with an isolated home. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 34–49. Check ignore behavior with Git itself including the tracked example exception. [git-scm.com](https://git-scm.com/docs/git-check-ignore).
- Lines 50–69. Run npm packing offline without lifecycle scripts using the real file list and positive controls. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 70–82. Use actual publish patterns and omit only aliases absent from the fixture. [docs.deno.com](https://docs.deno.com/runtime/fundamentals/configuration/).
- Lines 83–95. Compare the complete Deno simulation inventory with the selected files. Require Deno for the recorded run. [docs.deno.com](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 96–100. Submit each private path as an unexpected extra member and require rejection. [nodejs.org](https://nodejs.org/api/assert.html).
