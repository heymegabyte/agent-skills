## Why

- The client transport fix leaves a separate generator for MCP handlers. Most allow redirects to replay submitted bodies.

## What Changes

- Require HTTPS upstream configuration, reject redirects and omit ambient credentials across both generated transports and the checked-in provider pairs.
- Keep disabled routes disabled. Align their static request settings and remove duplicate Stripe path separators.
