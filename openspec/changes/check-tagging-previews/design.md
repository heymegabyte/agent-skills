## Input boundaries

- [W3C Trace Context](https://www.w3.org/TR/trace-context/#traceparent-header) specifies lowercase hexadecimal fields and nonzero trace and parent identifiers. Accept the version 00 subset used by the fleet.
- [Google server container preview](https://developers.google.com/tag-platform/tag-manager/server-side/debug) requires a configured preview. Generating headers locally cannot start or confirm a preview session.
- [Google consent guidance](https://developers.google.com/tag-platform/security/guides/consent) defines separate advertising and analytics signals. The local two-switch policy is a template. Diagnostic encodings do not prove consent or delivery.

## Verification

Offline tests compare the public stdio tool and library with synthetic inputs and cover missing values, malformed identifiers, and all four consent switch combinations. Keep the CLI independent of the TypeScript runtime.
