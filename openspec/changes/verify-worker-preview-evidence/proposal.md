## Why

The preview helper copies arbitrary URL tokens into a review link, including when Wrangler exits unsuccessfully. A successful upload can also lack a review URL.

## What Changes

- Separate upload success from availability of a validated review link.
- Check version and alias destinations against each other and the requested alias.
- Test recorded output, inconsistent fields and failures with a mocked command.

## Capabilities

### New Capabilities

- `verify-worker-preview-evidence` covers upload reports for Worker version URLs.

## Impact

The preview helper and offline tests change. No Worker upload or deployment occurs during verification.
