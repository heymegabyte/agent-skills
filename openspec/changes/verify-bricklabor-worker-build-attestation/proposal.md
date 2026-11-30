# Verify the Brick Labor Worker build attestation

## Problem and evidence

Brick Labor commit `0bf4d6f4a4545a09c5d4ac622f09142f7bbddf92` deployed as Cloudflare version `cdc77c4e-d208-47ac-93b0-f2afba0c25e1` with 100% traffic. Its root Worker delegates to the vendored theme.tools workflows entry point. The public `/api/status` field reports the vendored package's embedded build `a12171f7`. The consumer build script stamps `0bf4d6f` in a local module that the delegated route does not import. The existing production smoke expects the public field to equal that local stamp. This diagnostic cannot currently distinguish two deployments using the same vendored package.

## Outcome and ownership

Make one consumer deployment revision observable through the existing Worker status contract so the repository's production freshness check detects deployment drift. Coordinate with the theme.tools workflows owner if the shared entry point needs an explicit consumer build input. The Brick Labor change owner owns integration, tests, build, deploy, and verification. The shared package change, if required, has its own owner and acceptance.

Priority is medium because Wrangler can independently attest the active version and edge assets can be matched by content. This proposal depends on the deployed thin-shell entry point and the existing smoke and build stamp scripts.

## Acceptance

- The build and Worker receive the same consumer revision through a documented input.
- Two deployable builds from different consumer revisions produce different observable attestations with the same vendored package.
- The live freshness check validates the consumer revision and keeps the status endpoint's existing health behavior.
- Preserve the package revision as a separate diagnostic if the existing contract requires it. Verify through the clean production build, Wrangler dry-run, and live deployment checks.
