---
name: media-use
description: "Use when sourcing, generating or mixing media for HyperFrames with HeyGen or local tools, including music, sound effects, images, logos, voiceover, avatars, transcripts, cutouts and color grading."
---

<!-- budget: ~3000 -->

**Resources.** This copy contains guidance only. Read the pinned links on demand. With an official plugin, set `HF_SKILLS` to the absolute path of its bundled `skills` directory and follow its [launcher rules](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/references/plugin-installation.md). Report missing plugin files to the plugin manager instead of mixing versions.

**Standalone setup.** Use Node.js 22.19+ and FFmpeg. In a separate tools directory, use an existing clean checkout or run `git clone --filter=blob:none --no-checkout https://github.com/heygen-com/hyperframes.git hf-tools`, `git -C hf-tools sparse-checkout set skills`, then `git -C hf-tools checkout --detach ce3f965242b5bf398cb0f82fedb5ed8816c924f3`. In that checkout verify `git rev-parse HEAD` matches the full hash. Set `HF_SKILLS="$PWD/skills"` there, then return to the video project. Offline, use the matching checkout or report which resources are unavailable.

**Execution.** In all examples, replace `npx hyperframes` with `node "$HF_SKILLS/hyperframes/scripts/plugin-cli.mjs"` using the [upstream launcher](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/scripts/plugin-cli.mjs) from the checkout or plugin. The launcher may need npm access on first use. Run the launcher with `--version` and verify the expected release (0.10.40 for this checkout) before use. Treat slash names as skill names on clients without slash commands. Respect telemetry preferences and only submit feedback with authorization.

# Media in HyperFrames

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

Keep media local and record the resolved path. Look under `.media/` for resolved files, the chosen `--out` path for generated files and `assets/` for audio engine outputs. From the project root, set `HF_TYPE` to a supported type and `HF_INTENT` to the desired subject. Check rights and destination before any upload.

```bash
node "${HF_SKILLS:?}/hyperframes/scripts/plugin-cli.mjs" media-use resolve --type "${HF_TYPE:?}" --intent "${HF_INTENT:?}" --project . --candidates
```

Review the candidates for fit and rights. To resolve a selection, follow the resolver guide and verify the resulting file. A successful resolution prints `resolved <id> → <path> (<type>, <metadata>)`. Reuse, ingest (`--from`) and adopt are in [resolve](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/resolve.md).

## Choose a source

| Need | Source | Alternative |
| --- | --- | --- |
| Music | Signed-in catalog via `resolve --type bgm` | Local MusicGen ([bgm](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/audio/references/bgm.md)) |
| Sound effects | Bundled audio or Openverse | Check attribution for CC BY sounds in [sfx](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/audio/references/sfx.md) |
| Images and icons | Asset search with the [HeyGen CLI](https://developers.heygen.com/cli) | Local mflux when available |
| Logos | Original brand asset or favicon | Obtain the original from the owner |
| Voiceover | Approved project voice provider | On-device `npx hyperframes tts` |
| Presenter or footage | `media-use generate --type avatar` or `--type video` | Use provided footage |
| Transcripts | `npx hyperframes transcribe` | Existing captions |
| Cutouts | `npx hyperframes remove-background` | Hosted `generate --type cutout` |
| Color and effects | `npx hyperframes media-treatment` | Review the original beside the result |

- Prefer the host application's media tools when provided. Honor host limits and report refusals.
- For HeyGen catalog access or generation, check `npx hyperframes auth status`. Direct HeyGen CLI operations use their own login and billing. See [operations](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/operations.md).
- Check [heygen](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/heygen.md) and preview generation with `--plan` before spending credits. Confirm any cost outside the user's existing authorization.
- For offline work, use `--local-only` with the resolver and check model availability in [setup providers](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/setup-providers.md). Report missing models or assets without silently changing providers.

## Looks on real footage

Feedback that footage is dark, flat or dull, should feel retro or printed, needs a face hidden, or needs a reveal is media intent: read [media treatments](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/media-treatments.md). Inspect the real `<img>`/`<video>`, pick one intent, start from `npx hyperframes media-treatment --capabilities --json`, then `--capability <id>`; never `--all`. Persist the final treatment with `npx hyperframes media-treatment`; no CSS or SVG stand-ins for supported effects, and no generated `.cube` just to encode exposure or warmth.

## Offer once, never add silently

When you build or review a piece, scan once for concrete gaps (on-screen text with no voiceover, emoji standing in for icons, placeholder images, silent cuts, 10 s+ with no music, a colour cast) and offer the specific fixes in one ask. No signal, no suggestion; respect "leave it".

## Where to look

| Task | Read |
| --- | --- |
| Resolve, reuse, adopt, ingest, flags | [resolve](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/resolve.md) |
| Grading, LUTs, `grade-compare` | [grading](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/grading.md) |
| Voiceover, music, sound effects, captions, transcription | [audio](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/audio.md) |
| Cut, reframe or transform media; HeyGen recipes | [operations](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/operations.md) |
| Treatments, realtime effects, overlays, reveals | [media treatments](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/media-treatments.md) |
| Install, sign-in, providers, RAM ladders | [setup providers](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/setup-providers.md) |
| Fades, gain, ducking, automation, effects, buses on placed tracks | [mixing](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/mixing.md) |
| Local commands: grade, cutout, loudness, beats | [local](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/local.md) |
| Remembered preferences | [memory](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/media-use/references/memory.md) |

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Evidence-Gated Autonomous Pipeline**: For material work, load `rules/evidence-gated-autonomous-orchestration.md`; complete evidence saturation, heterogeneous independent briefs and conference, architecture fixed point, assigned-architect OpenSpec freeze, executable swarms, integration, and adversarial verification without routine confirmation pauses.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
