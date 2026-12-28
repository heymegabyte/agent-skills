## Why

Rules point to on-demand guidance that exists in the repository but disappears from the installed package. A dry run found missing Markdown documents in both distribution inventories. The preliminary scan also missed names containing digits.

## What Changes

- Reuse the catalog pointer checker to derive required local references.
- Include reviewed documents explicitly in npm and JSR and validate their membership before release.
- Keep external destinations separate from files required for offline use.

## Capabilities

### New Capabilities

- `ship-local-reference-guides` covers distribution of Markdown reached by local catalog pointers.

## Impact

The install grows by the selected guides. This change does not publish a release or include every future reference automatically.
