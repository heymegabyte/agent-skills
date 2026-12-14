# Stdio outcome evidence

## Decision

Forward descriptors directly to the driver and let Node finish naturally after child close. Treat PostHog flags as previews and generations as local receipts. Use the same SHA-256 trace mapping as the existing client for RTK records. Keep GA4 previews standalone so copies outside the repository need no extra module.

## Section research

The runner review covers routing, local trace status and the Langfuse, PostHog and Google Analytics adapters. The library review covers its two GA4 builders. External provider responses and deployments were outside the fixture run.

### mcp-servers/paperclip-mcp-stdio-runner.mjs

- Lines 1–8. Separate protocol output from operational messages and describe all three launch paths. [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 9–17. The runner uses native modules for subprocesses, trace identifiers and file URLs. [child_process](https://nodejs.org/api/child_process.html).
- Lines 18–23. Reject missing server IDs before dispatch. [process](https://nodejs.org/api/process.html).
- Lines 24–26. Use the isolated home directory for local receipts in tests. [os](https://nodejs.org/api/os.html).
- Lines 27–39. Marker inspection uses filesystem metadata and defaults off for unavailable files. [fs](https://nodejs.org/api/fs.html).
- Lines 40–54. Await local persistence before acknowledging a scrubbed receipt. Score storage remains separate. [fs](https://nodejs.org/api/fs.html).
- Lines 55–58. Apply the same digest truncation as the existing exporter to a UUID input. [crypto](https://nodejs.org/api/crypto.html).
- Lines 59–70. Count nonempty entries even when the summary limit is zero. [readline](https://nodejs.org/api/readline.html).
- Lines 71–83. Return canonical IDs, map RTK UUIDs and omit unrecognized identifiers. [otel](https://opentelemetry.io/docs/specs/otel/trace/api/).
- Lines 84–98. Keep recent entries bounded and isolate trace rows from other journal streams. [readline](https://nodejs.org/api/readline.html).
- Lines 99–108. Environment defaults affect launched programs. Do not infer a change to the running Node trust store. [process](https://nodejs.org/api/process.html).
- Lines 109–126. Preserve local configuration precedence. The offline tests use empty temporary homes. [fs](https://nodejs.org/api/fs.html).
- Lines 127–138. Provider configuration remains isolated to existing dispatch choices. No provider accounts are exercised. [process](https://nodejs.org/api/process.html).
- Lines 139–148. Existing mapping selects a single configured value before startup. [process](https://nodejs.org/api/process.html).
- Lines 149–155. Resolve the server base separately from binary delegation. [path](https://nodejs.org/api/path.html).
- Lines 156–162. Binary presence does not establish that a process started. [fs](https://nodejs.org/api/fs.html).
- Lines 163–171. Inherit the three descriptors. Preserve numeric status and fail after a signal or spawn error. [child_process](https://nodejs.org/api/child_process.html).
- Lines 172–188. Distinguish the unavailable probe from the built server allowlist. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 189–199. Convert the resolved entrypoint to a file URL before import. [url](https://nodejs.org/api/url.html).
- Lines 200–209. Route each built-in service to exactly one stdio handler. [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 210–219. Missing integrations surface explicit unavailable probes. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 220–238. Dispatch telemetry and tool services separately and fail unknown names. [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 1525–1538. Only opt-in RTK counts can reach the existing exporter. No live client is needed for these checks. [process](https://nodejs.org/api/process.html).
- Lines 1539–1555. Preserve the existing bounded initialization and test only the disabled route. [child_process](https://nodejs.org/api/child_process.html).
- Lines 1556–1567. Keep shared startup work separate from each local receipt. [process](https://nodejs.org/api/process.html).
- Lines 1568–1574. Health describes configured state and local counts. It does not promise connectivity. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1575–1597. Restrict optional measurements to declared nonnegative counters. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1598–1610. Describe both local storage modes without promising cloud queue visibility. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1611–1621. The endpoint audit reports compatibility without posting a trace. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1622–1643. Require a trace identifier, score name and value before processing. [trace](https://www.w3.org/TR/trace-context/).
- Lines 1644–1668. Report the origin and selected storage scope without conflating local and retry counts. [url](https://nodejs.org/api/url.html).
- Lines 1669–1681. Reject inconsistent filtered and eligible counts before receipt creation. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1682–1698. Use the shared RTK digest in the ingestion response so status can reconstruct it. [crypto](https://nodejs.org/api/crypto.html).
- Lines 1699–1713. Ordinary traces already use a compact ID and need no second hash. [crypto](https://nodejs.org/api/crypto.html).
- Lines 1714–1725. Clamp status requests and keep endpoint previews distinct from delivery. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 1726–1740. Reject zero score identifiers and return local storage evidence. [trace](https://www.w3.org/TR/trace-context/).
- Lines 1741–1757. Latency is in seconds. Reject negative observations and preserve zero. [ai](https://posthog.com/docs/llm-analytics/manual-capture).
- Lines 1758–1764. Memory persistence describes a proposed browser setting. [config](https://posthog.com/docs/libraries/js/config).
- Lines 1765–1781. Accept variants and booleans. A missing observation cannot stand for an enabled flag. [flags](https://posthog.com/docs/feature-flags/adding-feature-flag-code).
- Lines 1782–1797. The local replay preset lists input and selector masking preferences. [privacy](https://posthog.com/docs/session-replay/privacy).
- Lines 1798–1814. Validate identifiers and nonblank dimensions before persisting generation metadata. [trace](https://www.w3.org/TR/trace-context/).
- Lines 1815–1831. Preserve false and control variants. No survey or network activity is implied. [flags](https://posthog.com/docs/feature-flags/adding-feature-flag-code).
- Lines 1832–1846. Consent previews keep analytics and advertising inputs separate. [gtm](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 1847–1862. Declare the scalar event preview and optional identifiers. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 1863–1878. Preview only caller-supplied headers. [trace](https://www.w3.org/TR/trace-context/).
- Lines 1879–1903. Keep consent categories explicit. Encoded values are local predictions. [gtm](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 1904–1918. Bound names and parameter lengths before assembling the preview. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 1919–1927. Include session and trace fields when counting parameters. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 1928–1936. Use consent.ad_personalization with DENIED in place of the deprecated boolean. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 1937–1954. Require valid version 00 headers without generating preview context. [trace](https://www.w3.org/TR/trace-context/).

### bin/lib/sovereign-8-pillar-agent-telemetry.ts

- Lines 195–204. Preserve client, transaction, currency and item inputs in the purchase builder. [purchase](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference/events).
- Lines 205–224. Express the existing advertising restriction through the supported consent field. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 685–699. Require valid event and session identity in the library builder. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 700–706. Leave two parameter slots for trace and session IDs. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 707–716. Align the library consent object with the standalone preview. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).

### tests/stdio-outcomes.test.mjs

- Lines 1–18. Exercise the actual runner with a bounded child process and temporary home. [child_process](https://nodejs.org/api/child_process.html).
- Lines 19–38. Distinguish invalid arguments and tool errors from successful text content. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 39–57. Check full byte delivery, numeric exit, signal and missing interpreter with a temporary driver. [child_process](https://nodejs.org/api/child_process.html).
- Lines 58–71. Test false, true and string variants alongside invalid input. [flags](https://posthog.com/docs/feature-flags/adding-feature-flag-code).
- Lines 72–85. Confirm only the valid generation reached the local record. [ai](https://posthog.com/docs/llm-analytics/manual-capture).
- Lines 86–95. Compare the caller ID with the stored summary in JSONL and journal modes. [otel](https://opentelemetry.io/docs/specs/otel/trace/api/).
- Lines 96–106. Assert denial in all three payloads and reject the deprecated key. [ga4](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
