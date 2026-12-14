# Verification

- The new typed consumer failed compilation before the generator repair. It now accepts the expected alternatives, requires declared inputs and rejects a wrong reference literal. The mock also exercises JSON errors, bodyless responses, text, binary and multipart data.
- `npm run test:forge` passed four tests. The suite emits declarations, imports all 11,782 aliases, rejects top-level any and never, and compares ordered alias names with the starting snapshot. It verifies all 4,232 operation signatures against the recorded method, verb, path arguments and URL expressions.
- Each method runs once against an intercepted Fetch call. The suite compares query repetition, body encoding, HTTP verbs and encoded parameters. It checks guide entries against the local source. The 78 conflicting historical slugs now have unambiguous method names and HTTP paths. A collision fixture checks distinct filenames and YAML round trips.
- `npm run check:catalog` found eight missing skill entries on the first archive pass. The complete packaged skills now pass all four forge tests in the unpacked tarball, 630 required files, both route profiles, the three installed hooks and 22 catalog tests.
- The source of the inventory was c50f15e5. Tests use TypeScript 7.0.2. No live API call, compatibility test against every upstream schema, credential check or registry publication occurred.

## Service-specific evidence

- [GitHub contents](https://docs.github.com/en/rest/repos/contents#delete-a-file) requires a DELETE body for file deletion. Restored 17 declared DELETE bodies. The [Stripe client](https://github.com/stripe/stripe-node/blob/master/src/StripeResource.ts#L93-L95) puts reads and deletes in the query. Restored 32 Stripe DELETE query arguments.
- [PostHog](https://posthog.com/docs/api) requires host selection. [Twilio Messaging](https://www.twilio.com/docs/messaging/api/alphasender-resource) uses form inputs. [Resend](https://resend.com/docs/api-reference/emails/send-email) accepts a single recipient or a list.
- [OpenAI file content](https://developers.openai.com/api/reference/resources/files/methods/content) needs byte-preserving handling. [Bitwarden](https://bitwarden.com/help/public-api/) limits the public API to organization administration. Historical cipher entries remain labeled as unavailable on that host.
- Check each provider's current version and request conventions before use. This snapshot does not infer missing endpoint schemas, implement all custom serialization styles or supply provider-specific authentication.
