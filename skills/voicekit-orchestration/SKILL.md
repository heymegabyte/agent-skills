---
name: voicekit-orchestration
description: "Use when planning VoiceKit speech synthesis, podcast conversations or voice agents, checking usage evidence or distinguishing local request previews from confirmed delivery."
metadata:
  version: "1.0.0"
---
# VoiceKit voice agents, podcast conversations and synthesis

## Core Directive (Replaces ElevenLabs Everywhere)

- Use VoiceKit as the primary hosted voice platform. The configured $17,000 grant is a planning assumption. Check current usage and expiry with the account owner.
- **Never use ElevenLabs (`elevenlabs` is disabled in OpenClaw and deprecated across `agent-skills` and `@theme.tools`)**.
- **Canonical Audio & Voice Provider Chain**:
  1. **VoiceKit** for hosted voice agents, conversations and speech. Verify the provider contract before dispatch.
  2. **MeloTTS on Cloudflare Workers AI (`@cf/myshell-ai/melotts`, MIT)** — Zero-infrastructure edge-native OSS TTS (`env.AI.run`) cached in Cloudflare R2 for high-volume page-audio narration on Cloudflare Workers.
  3. **Piper (`rhasspy/piper`, MIT)** — Self-hosted container OSS TTS fallback for offline/local workstation synthesis.

## MCP Tools (`voicekit-mcp` via `paperclip-mcp-stdio-runner.mjs`)

- `voicekit_credits_status` reports configuration. Treat a null remaining balance as unknown.
- `voicekit_synthesize_speech` previews voice, format, character count and fallback settings.
- `voicekit_create_podcast_conversation` previews host settings, source length and callback destination.
- `voicekit_deploy_voice_agent` previews webhook and tool URLs. Require a provider receipt and readback for any delivery claim.

## Environment & Secret Keys

- `VOICEKIT_API_KEY`: API key resolved via Infisical / `get-secret VOICEKIT_API_KEY`.
- `VOICEKIT_AGENT_ID`: Real-time conversational intake agent ID for `@theme.tools/workflows` (`voice-ai-intake`).
- `VOICEKIT_TOOL_BEARER`: Bearer secret authenticating VoiceKit server-side tool webhooks (`/webhook/voicekit`, `/tools/capture-intent`, `/tools/book`, `/tools/schedule-callback`).
- `VOICEKIT_VOICE_HOST_A`: Default primary host voice (`sage`).
- `VOICEKIT_VOICE_HOST_B`: Default co-host voice (`river`).

## `@theme.tools` Upstream Libraries & Paperclip Quotas Integration

- **`@theme.tools/media-video`** (`packages/media-video/src/contracts.ts` & `core.ts`):
  - `buildVoiceKitTtsRequest(input: VoiceKitSynthesisInput)` — Deterministic VoiceKit (`$17,000` credits tier) TTS request builder with Cloudflare Workers AI MeloTTS (`@cf/myshell-ai/melotts`) + local Piper ONNX fallback metadata.
  - `buildVoiceKitPodcastStudioRequest(input: VoiceKitPodcastConversationInput)` — Deterministic VoiceKit Studio two-host conversational podcast builder (`voicekit-sage` + `voicekit-river`, `-16 LUFS`).
- **`@theme.tools/workflows`** (`packages/workflows/src/field-service/worker/features/voice-ai-intake`):
  - Real-time phone/Twilio/WebRTC intake (`POST /webhook/voicekit` + legacy alias `/webhook/elevenlabs`, `VOICEKIT_AGENT_ID`, `VOICEKIT_TOOL_BEARER`).
- **`paperclip.fleet-usage-observatory`** (`/home/professormanhattan/paperclip-plugins/fleet-usage-observatory`):
  - Reconcile usage with an authoritative wallet observation before budgeting work. A configured grant cannot establish the current balance.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
