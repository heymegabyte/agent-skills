# Clarify workspace decisions before execution

Four rule summaries hide the conditions for choosing local checks, image builds, repository cleanup or shared provisioning. The container example also overwrites the result with a second build and accepts redirects from its health check.

- Give each rule a specific task description while preserving the current packs and triggers.
- Require lint before build, exact HTTP success and cleanup scoped to the launched container. Separate prebuilt images from builds that start with a Dockerfile.
- Clarify tracked assets, host-specific exceptions and revision verification. Exercise the example with offline substitutes.
