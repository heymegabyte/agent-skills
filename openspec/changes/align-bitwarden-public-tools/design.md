## Scope

The [Public API](https://bitwarden.com/help/public-api/) excludes individual items. The [Vault Management API](https://bitwarden.com/help/bitwarden-apis/) requires a separate service. Automatically switching to that service would change the trust boundary.

## Implementation

Remove the unsupported schemas, descriptors and dispatch blocks from the checked-in server snapshots. No Bitwarden input specification is tracked here. Guard future regeneration with an exact discovery list and offline calls to every retired name. Keep the shared generator provider-neutral.

## Verification

Use synthetic arguments with a recording transport, run paired HTTP and catalog checks and compare generated output. These tests cannot establish live support for every retained route.
