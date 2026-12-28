# Voice routing and evidence

Keep the two canonical documents aligned with rules/package-preference-registry.md. Public provider documentation describes product behavior. It cannot verify a tenant's credits, supported voices, callback registration or completed delivery.

## Section research

Ranges refer to the original files.

### skills/voicekit-orchestration/SKILL.md

- Lines 1–8. Keep the portable name and use the description for discovery per the [Agent Skills specification](https://agentskills.io/specification).
- Lines 9–16. [Cloudflare's retirement notice](https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/) lists the old speech route for removal on November 20, 2026 with HTTP 410 and code 5028. Retire the route without authorizing another hosted provider.
- Lines 9–16. Distinguish the [archived implementation](https://github.com/rhasspy/piper) from the [current GPL-3.0 engine](https://github.com/OHF-Voice/piper1-gpl). Check each [voice model card](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md) and its underlying terms. The [Lessac card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/high/MODEL_CARD) illustrates separate dataset terms.
- Lines 18–24. Compare [MCP tool results](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) with the local voicekit-mcp handler in mcp-servers/paperclip-mcp-stdio-runner.mjs. Its four preview tools cannot certify delivery. Treat legacy fallback metadata as untrusted configuration.
- Lines 25–32. Follow [Worker secret bindings](https://developers.cloudflare.com/workers/configuration/secrets/) and the sender's [webhook validation contract](https://www.twilio.com/docs/usage/webhooks/webhooks-security). Keep tool authorization separate from inbound provider authentication.
- Lines 33–42. [VoiceKit documentation](https://docs.voicekit.com/intro) covers calling and event workflows. Check speech and podcast capabilities against the actual adapter and authorized tenant. Reconcile charges against independent evidence.
- Lines 43–49. Preserve the repository-managed dispatch section from bin/enforce-multi-swarm-across-skills.ts. Keep owner, review and release checks scoped to the approved task.

### rules/website-build-doctrine.md

- Lines 64–79 and 85–97. Preserve page audio and [telephony](https://docs.livekit.io/telephony/) as separate capabilities. Keep the approved fallback limited to narration. Require [equivalent text](https://www.w3.org/WAI/WCAG22/Understanding/audio-only-and-video-only-prerecorded.html) and [user-controlled audio](https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html).
- Lines 104–108 and 124–128. Keep the existing typed alternative, visitor confirmation and audio consent behavior. Voice metadata cannot authorize recording or publication.

## Verification boundary

Check tracked copies, portable discovery, the rule's pack membership and local preview field names without invoking a voice tool. This change covers guidance only. Assess runtime adapters and deployment configuration separately.
