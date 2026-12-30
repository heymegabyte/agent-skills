---
name: voicekit-orchestration
description: "Use when planning VoiceKit speech synthesis, podcast conversations or voice agents, checking usage evidence or distinguishing local request previews from confirmed delivery."
metadata:
  version: "1.0.1"
---

<!-- budget: ~1600 -->
# VoiceKit voice agents, podcast conversations and synthesis

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

## Choose the voice route

1. Use **VoiceKit** as the primary hosted provider for voice agents, podcast conversations and narration. Verify the authorized account, supported operation, voices, region, cost and spending approval. Keep ElevenLabs disabled.
2. For speech synthesis only, use **`piper-local`** when the local engine and selected voice are provisioned, tested and licensed for the intended use. Confirm that the model, matching configuration and language are available on the target host.
3. If any local prerequisite is uncertain, keep the accessible text or transcript available and report the unavailable audio. Never switch hosted providers automatically. Local narration cannot replace phone service, transcription or hosted podcast orchestration.

Check the installed [Piper engine license](https://github.com/OHF-Voice/piper1-gpl) and each voice's [MODEL_CARD](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md) separately, including dataset and distribution terms. Verify a short synthetic sample before relying on the local route. Discard stale fallback entries for [retired Workers AI models](https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/).

## Interpret the MCP previews

The `voicekit-mcp` tools in `paperclip-mcp-stdio-runner.mjs` return request previews. An `ok` result with `modeOfOperation: "preview"` and `delivered: false` cannot establish delivery.

- `voicekit_credits_status` reports configuration. Treat `remainingUsd: null` or `balanceVerified: false` as unknown. A configured grant does not establish spending authority.
- `voicekit_synthesize_speech` previews a voice, format and input length. A fallback label alone cannot prove a local installation or voice license.
- `voicekit_create_podcast_conversation` previews two host settings, input length and callback destination. Confirm voice IDs, rights and the authorized HTTPS destination before dispatch.
- `voicekit_deploy_voice_agent` previews webhook and tool URLs. Compare them with the intended service and authenticated routes before any deployment.

## Scope configuration and callbacks

- Resolve `VOICEKIT_API_KEY` through the approved project broker and [server-side binding](https://developers.cloudflare.com/workers/configuration/secrets/). Keep values, recordings and private transcripts out of logs and prompts.
- Bind `VOICEKIT_AGENT_ID` to the intended tenant and environment. Treat `VOICEKIT_VOICE_HOST_A` and `VOICEKIT_VOICE_HOST_B` as project settings. Verify the preview aliases `voicekit-sage` and `voicekit-river` before use.
- Protect server-side tool requests with the approved `VOICEKIT_TOOL_BEARER` binding. Authenticate inbound callbacks separately per sender. For direct Twilio requests, [validate Twilio signatures](https://www.twilio.com/docs/usage/webhooks/webhooks-security).
- Confirm recording and transcription permissions, retention and access rules. Deduplicate retries and require explicit confirmation for consequential actions such as booking.

## Verify the adapter, usage and delivery

- Check `buildVoiceKitTtsRequest` and `buildVoiceKitPodcastStudioRequest` against the installed `@theme.tools/media-video` version. Confirm the provider contract before dispatch. [VoiceKit calling documentation](https://docs.voicekit.com/intro) alone cannot establish a podcast endpoint or entitlement.
- Match the `@theme.tools/workflows` intake route to the approved host. The local preview uses `/api/voice-ai-intake/webhook/voicekit` and `/api/voice-ai-intake/tool/` for booking, intent capture and callback scheduling.
- Reconcile `paperclip.fleet-usage-observatory` estimates with an authoritative balance, expiry and pending charges before budgeting. Reconcile ambiguous attempts before retrying.
- For hosted output, retain the provider receipt and verify final status. Play the resulting audio, check the transcript and confirm publication separately. For agents, verify deployed configuration and an authorized test interaction.
- For local speech, record the engine and voice versions, rights review and playback result. Label the output as local. Keep preview, generated, deployed and published states distinct.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
