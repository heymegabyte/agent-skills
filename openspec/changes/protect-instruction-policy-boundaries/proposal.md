# Preserve instruction file ownership

## Why

The repository projector can consume prose around inline delimiter examples or accept a malformed second delimiter. Global repair decodes malformed input with replacement, changing bytes outside the managed region. The two paths disagree on policy identity checks.

## What changes

Share the managed delimiter parser, reject malformed source metadata and ambiguous target boundaries, decode instruction files strictly and verify the repair examples with disposable files. Keep the current canonical policy and provider-specific instructions intact.

## Impact

Malformed or ambiguous inputs need review. No global instructions are installed by this change. Verified legacy upgrades and exact prior-policy migrations remain available.
