# Supported client verification

On 2026-11-29 UTC, the published LiteLLM route returned HTTP 401 for anonymous model discovery, HTTP 200 for credentialed discovery, and HTTP 200 for a credentialed bounded DeepSeek Flash inference. Cloudflare Ray IDs were `a61f66a58be4fbc3-EWR`, `a61f66aa0ebafbc3-EWR`, and `a61f66b2aa04fbc3-EWR`, respectively.

The installed OpenCode/DeepSeek adapter then passed live readiness, ran in a disposable Git fixture, and exited zero. It changed exactly the approved README to the expected text. Launcher receipt timestamps were `2026-11-29T06:02:45.788Z` through `2026-11-29T06:03:03.284Z`.

Cloudflare still reports Browser Integrity Check enabled at the zone and no explicit override in the two existing configuration rules. These probes establish the currently supported client path. The earlier blocked client profiles still require an owner decision before any edge configuration change.

The follow-up instruction audit verified four installed policy homes and all generated mirrors. All 32 router tests passed. The runbook now scopes GitHub scheduling to GitHub-triggered coding turns, and the provider policy describes observed cooldown and approved fallback behavior.
