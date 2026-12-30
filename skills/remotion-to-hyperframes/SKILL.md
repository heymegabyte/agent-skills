---
name: remotion-to-hyperframes
description: "Use when porting Remotion, Motion Canvas, Lottie, Three.js, p5.js, HTML animation or rendered footage into HyperFrames and checking frame parity with the original."
---

<!-- budget: ~3100 -->

**Resources.** This copy contains guidance only. Read the pinned links on demand. With an official plugin, set `HF_SKILLS` to the absolute path of its bundled `skills` directory and follow its [launcher rules](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/references/plugin-installation.md). Report missing plugin files to the plugin manager instead of mixing versions.

**Standalone setup.** Use Node.js 22.19+ and FFmpeg. In a separate tools directory, use an existing clean checkout or run `git clone --filter=blob:none --no-checkout https://github.com/heygen-com/hyperframes.git hf-tools`, `git -C hf-tools sparse-checkout set skills`, then `git -C hf-tools checkout --detach ce3f965242b5bf398cb0f82fedb5ed8816c924f3`. In that checkout verify `git rev-parse HEAD` matches the full hash. Set `HF_SKILLS="$PWD/skills"` there, then return to the video project. Offline, use the matching checkout or report which resources are unavailable.

**Execution.** In all examples, replace `npx hyperframes` with `node "$HF_SKILLS/hyperframes/scripts/plugin-cli.mjs"` using the [upstream launcher](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/scripts/plugin-cli.mjs) from the checkout or plugin. The launcher may need npm access on first use. Run the launcher with `--version` and verify the expected release (0.10.40 for this checkout) before use. Treat slash names as skill names on clients without slash commands. Respect telemetry preferences and only submit feedback with authorization.

# Import into HyperFrames

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

HyperFrames is the container: its tracks, sub-compositions and variables are editable in Studio whatever runs inside a clip. Bring each part in at the highest level it supports and record which level you used.

| Level | For | How | Editable in Studio afterwards |
| --- | --- | --- | --- |
| Native | code that can become HTML + GSAP: most Remotion, HTML/CSS/GSAP animation, simple Motion Canvas | translate it, then verify frame by frame | every element; variables, catalog, presets apply |
| Hosted | code that can draw any requested frame in a browser: canvas, p5.js, Three.js, Lottie, WebGL, other JS animation | keep the code and drive it from HyperFrames time | timing, position, exposed parameters |
| Media | anything that outputs video or frames: Manim, After Effects, Blender, PIL, moviepy | render to a file and use it as a clip | cut, place, layer; not the pixels inside |

Code that depends on wall-clock time, live physics or the network can only come in as media.

## Native: translate, then verify

1. For Remotion, inspect [the Python linter](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/scripts/lint_source.py) in the verified bundle, then run `python3 "$HF_SKILLS/remotion-to-hyperframes/scripts/lint_source.py" "/path/to/source"`. If unavailable, flag the missing preflight and leave the translation unverified. Blockers (`useState`, `useReducer`, `useEffect` with dependencies, async `calculateMetadata`, React UI kits such as MUI, Chakra, Mantine, antd, shadcn, Radix, NextUI) don't translate: host them or refactor them out, never approximate ([escape hatch](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/escape-hatch.md)). Review warnings individually. Preserve asset readiness, computed values and hook behavior. Document omitted build configuration and any unresolved differences.
2. Translate to the `/hyperframes` contract: one sub-composition per scene, times in seconds (`frame / fps`), asset paths relative to the project root without a leading slash. Each Remotion API's equivalent is in [api map](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/api-map.md). Put Remotion's render-page rule `* { box-sizing: border-box; }` once in the root `index.html` `<style>`: without it every bordered or padded element grows by its border and padding.
3. Keep it editable: the source's props become `data-composition-variables` bound with `data-var-text`, `data-var-src` or `var(--id)`; each `Sequence` becomes a timed clip or a sub-composition. Convert local frames to root time with the accumulated sequence offsets exactly once. For example, frame 0 inside nested offsets 30 and 15 starts at 1.5 s at 30 fps. A reused component becomes one sub-composition mounted several times with `data-variable-values`.
4. Sample each scene and both sides of cuts with `npx hyperframes diff original.mp4 . --at 0.5,1.5,2.5`, replacing the example seconds. After rendering, score every frame with `npx hyperframes diff original.mp4 hf.mp4`. Review the worst frames and SSIM against [eval](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/eval.md). For a consistent baseline, set `Config.setVideoImageFormat("png")` and `Config.setColorSpace("bt709")` in Remotion.
5. Write what didn't translate cleanly (dropped volume ramps, approximated presentations, substituted fonts) to `TRANSLATION_NOTES.md`.

| Remotion | Read |
| --- | --- |
| `Composition`, `defaultProps`, `schema`, `calculateMetadata` | [parameters](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/parameters.md) |
| `Sequence`, `Series`, `Loop`, `AbsoluteFill`, `Freeze` | [sequencing](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/sequencing.md) |
| `useCurrentFrame`, `interpolate`, `spring`, `Easing`, `interpolateColors` | [timing](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/timing.md) |
| `Audio`, `Video`, `Img`, `IFrame`, `staticFile`, `delayRender` | [media](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/media.md) |
| `TransitionSeries`, `@remotion/transitions` | [transitions](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/transitions.md) |
| `@remotion/lottie` | [lottie](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/lottie.md) |
| `@remotion/google-fonts`, `Font.loadFont`, `@font-face` | [fonts](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/fonts.md) |
| What can't be ported | [limitations](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/remotion-to-hyperframes/references/limitations.md) |

Before hand-building a named visual the source used, search `npx hyperframes catalog --query "<the visual, in English>" --json`: it ranks the whole registry with nothing installed.

## Hosted

Keep the code and let HyperFrames own the clock: it draws the frame for the time it is given. The seek protocol and the built-in adapters for Lottie, Three.js, anime.js, WAAPI and CSS animations are in [runtimes](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/references/runtimes.md). No `requestAnimationFrame` loop or timer as the time source, seeded randomness only, and `data-duration` on the root when nothing else defines the length.

## Media

`<video class="clip" data-has-audio="true" src="assets/x.mp4" ...>`, or `muted` when it is silent. Probe the source and output streams. Verify trim points, sync, channel presence and silence where expected.

In the final message, list each imported part with its level, what a person can change in Studio, and how the frame-by-frame comparison came out.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Evidence-Gated Autonomous Pipeline**: For material work, load `rules/evidence-gated-autonomous-orchestration.md`; complete evidence saturation, heterogeneous independent briefs and conference, architecture fixed point, assigned-architect OpenSpec freeze, executable swarms, integration, and adversarial verification without routine confirmation pauses.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
