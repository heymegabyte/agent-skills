# Publish reproducible social previews

## Why

The route examples promised immutable content at a changing slug, discarded old cards solely by age and failed to initialize their renderer consistently. They emitted incomplete or unescaped social metadata. Fix this before another site follows the examples.

## What changes

- Separate authorized rendering from public delivery and version each published URL by the final image bytes.
- Return structured metadata for initial React HTML and check the contract against current site validators.
- Cover publication, updates, retention, unknown objects and storage failures with local examples and executable tests.

## Impact

Two media guides and their offline tests change. Consumers supply approved images, their shared renderer and a public card bucket. No live service configuration, storage operations or new dependencies are required for this review.
