## Scope

[Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/) can use production resources. The helper never probes or promotes them.

## Contract

Preserve the parsed fields and upload success indicator. Use reviewReady only for a successful upload with a matching HTTPS version URL. Prefer the requested alias when its Worker and account match. Treat a missing or invalid alias as unavailable and fall back to the version URL.

## Evidence

Mock Wrangler with captured output and failure controls. Confirm that conflicting fields, a missing destination, timeouts and command failures never produce a misleading review link. A syntactically consistent link does not prove reachability.
