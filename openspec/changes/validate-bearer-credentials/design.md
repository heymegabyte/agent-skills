# Bearer and Basic value checks

## Decision

Apply the [Bearer header grammar](https://www.rfc-editor.org/rfc/rfc6750#section-2.1) only to bearer access tokens. Preserve the distinct [Twilio key pair](https://www.twilio.com/docs/usage/requests-to-twilio) contract. Require strings before regex matching so numbers and arrays cannot silently become credentials.

## Compatibility

Keep the independently copied templates usable without a new runtime dependency. Use the same positive and negative examples across the adapters. Opaque refresh tokens and Basic secrets follow their existing rules.

## Verification

Use synthetic tokens, intercepted requests and local issuers. An invalid credential must produce no upstream request. An invalid issuer response must leave the cache ready to fetch again. Local syntax cannot establish provider acceptance.
