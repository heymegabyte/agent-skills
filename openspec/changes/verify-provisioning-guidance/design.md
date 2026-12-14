## Decision

Use explicit lifecycle states. Remove conflicting guidance about routine overwrites, unscoped discovery, long-lived administration, partial disclosure and assumed atomic writes. Preserve provider and host ownership boundaries.

## Research and verification

### rules/secret-provisioning.md

- Lines 1–19. Maintain the existing selectors and route to the distinct host and project boundaries. [YAML](https://yaml.org/spec/1.2.2/) [Machine identities](https://infisical.com/docs/documentation/platform/identities/machine-identities)
- Lines 20–27. Scope planning to named, authorized dependencies. [OWASP secrets lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) [Machine identities](https://infisical.com/docs/documentation/platform/identities/machine-identities)
- Lines 28–43. Keep unavailable, absent and already present states distinct. Avoid blind reconciliation. [Secret management](https://docs.aws.amazon.com/secretsmanager/latest/userguide/best-practices.html) [Rotation](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html)
- Lines 44–50. Resolve aliases by project identity and purpose. Separate public settings. [Machine identities](https://infisical.com/docs/documentation/platform/identities/machine-identities) [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- Lines 51–59. Use service-scoped bindings, keep administrative identities separate and isolate development. [Worker bindings](https://developers.cloudflare.com/secrets-store/integrations/workers/) [Secrets Store](https://developers.cloudflare.com/secrets-store/) [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/) [Cloudflare identity](https://developers.cloudflare.com/fundamentals/api/get-started/keys/)
- Lines 60–66. Use version-aware updates and record partial completion. [Rotation](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html) [OWASP secrets lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- Lines 67–74. Preserve live consumers and require tested recovery before changes. [OWASP key lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html) [Rotation](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html)
- Lines 75–80. Limit evidence to status and references. Test failure output without sensitive inputs. [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) [Node test runner](https://nodejs.org/api/test.html)

### rules/secret-auto-provisioning.md

- Lines 1–26. Keep routing metadata and authorize creation separately from discovery. [Machine identities](https://infisical.com/docs/documentation/platform/identities/machine-identities) [YAML](https://yaml.org/spec/1.2.2/) [OWASP secrets lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- Lines 27–40. Separate first-use material from encryption recovery and existing session keys. [OWASP key lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html) [OWASP secrets lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- Lines 41–49. Separate service owners and distinguish verification state from resource existence. [Stripe key safety](https://docs.stripe.com/keys-best-practices) [Stripe webhooks](https://docs.stripe.com/webhooks) [Cloudflare identity](https://developers.cloudflare.com/fundamentals/api/get-started/keys/) [GitHub access policy](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) [SES verification](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html)
- Lines 50–66. Leave consent, billing and restricted features with the account authority. [OAuth verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance) [GitHub access policy](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- Lines 67–80. Track rotation owners and storage boundaries independently of deployment. [Rotation](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html) [Machine identities](https://infisical.com/docs/documentation/platform/identities/machine-identities) [GitHub secrets](https://docs.github.com/en/actions/concepts/security/secrets)
- Lines 81–90. Remove value fragments and private payloads from audit evidence. [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) [OWASP secrets lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- Lines 91–105. Separate preflight, changes, verification and recovery. Keep partial outcomes visible. [Secret management](https://docs.aws.amazon.com/secretsmanager/latest/userguide/best-practices.html) [Rotation](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html) [SES verification](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html)

### tests/provisioning-guidance.test.mjs

- Lines 1–23. Check the prose budget, required references and previously observed unsafe wording using local text fixtures. [Node test runner](https://nodejs.org/api/test.html) [Node file operations](https://nodejs.org/api/fs.html) [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

## Verification boundary

These are documentation regression checks. No credentials, live accounts, deployments or provider operations were used to test them.
