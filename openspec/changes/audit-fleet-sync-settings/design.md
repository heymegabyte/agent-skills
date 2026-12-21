## Local configuration

Apply defaults only to missing [model settings](https://docs.openclaw.ai/concepts/model-failover) and [workspace options](https://docs.openclaw.ai/gateway/config-agents/workspace-and-bootstrap). Validate collection shapes before spreading settings. Preserve unknown fields and refuse invalid [UTF-8](https://encoding.spec.whatwg.org/).

## Provider adapters

Distinguish regular files from searchable directories. Keep the existing provider search order and test discovery without invoking a provider. Check [authentication](https://antigravity.google/docs/install/?tab=cli) separately from executable discovery.

## Verification boundaries

Exercise copies in temporary homes. Preserve partial failure reporting and the existing stage boundaries. No host configuration, live provider or gateway registry operation is required. This change does not add JSON5 parsing or a transaction across files.

## Gateway registry

The [OpenClaw CLI](https://docs.openclaw.ai/cli/plugins) requires the gateway owner to stop the gateway before refreshing the registry. Use `--refresh-offline` only after obtaining exclusive offline access. The option is an operator assertion. Sync never stops a service and cannot independently verify exclusive ownership.
