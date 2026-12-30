---
name: hyperframes-registry
description: "Use when searching the HyperFrames catalog or installing editable blocks with hyperframes add, including transitions, overlays, kinetic type, charts, captions, camera moves and film effects."
---

<!-- budget: ~2600 -->

**Resources.** This copy contains guidance only. Read the pinned links on demand. With an official plugin, set `HF_SKILLS` to the absolute path of its bundled `skills` directory and follow its [launcher rules](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/references/plugin-installation.md). Report missing plugin files to the plugin manager instead of mixing versions.

**Standalone setup.** Use Node.js 22.19+ and FFmpeg. In a separate tools directory, use an existing clean checkout or run `git clone --filter=blob:none --no-checkout https://github.com/heygen-com/hyperframes.git hf-tools`, `git -C hf-tools sparse-checkout set skills`, then `git -C hf-tools checkout --detach ce3f965242b5bf398cb0f82fedb5ed8816c924f3`. In that checkout verify `git rev-parse HEAD` matches the full hash. Set `HF_SKILLS="$PWD/skills"` there, then return to the video project. Offline, use the matching checkout or report which resources are unavailable.

**Execution.** In all examples, replace `npx hyperframes` with `node "$HF_SKILLS/hyperframes/scripts/plugin-cli.mjs"` using the [upstream launcher](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/scripts/plugin-cli.mjs) from the checkout or plugin. The launcher may need npm access on first use. Run the launcher with `--version` and verify the expected release (0.10.40 for this checkout) before use. Treat slash names as skill names on clients without slash commands. Respect telemetry preferences and only submit feedback with authorization.

# HyperFrames registry

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

Starting from an item is faster and usually better than writing the effect yourself, and an installed item is ordinary source in your project: change it, cut it down, restyle it.

## Find and install

```bash
node "${HF_SKILLS:?}/hyperframes/scripts/plugin-cli.mjs" catalog --query "typewriter reveal" --json
# After review, set HF_ITEM to the chosen item name and run separately.
node "${HF_SKILLS:?}/hyperframes/scripts/plugin-cli.mjs" add "${HF_ITEM:?}" --json
```

- Query in English even when the video is not: the catalog is indexed in English, and another script returns `No searchable words in query`, which is not a gap.
- Ranking is local. Check manifest availability and telemetry settings before relying on offline operation. The default `words` tier only finds items that reuse your words; `--on-device` ranks by meaning after a one-time ~33 MB download. Offer that download and let the person decide; never enable it silently. The `--json` envelope names the tier that answered.
- Narrow with `--type block|component` and `--tag <tag>`. `add <tag>` installs every block with that tag; dependencies install first. `add` needs the network even for an item installed before; search works offline from the cached manifest.
- If no item fits, explain the gap locally. Only with authorization, use `feedback --search-miss --wanted "<effect>" --tier <tier>` with a generic description. Keep the original query private.

Tiers, `dropped` and `unindexed`, stale indexes, offline behaviour: [search](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-registry/references/search.md).

## What's in it

| Blocks: a scene with its own timeline | Examples |
| --- | --- |
| Transitions | `beat-freeze-cut`, `chromatic-radial-split`, `cinematic-zoom` |
| Overlays and lower thirds | `camcorder-hud`, `editorial-flash-overlay`, `lt-clean-bar` |
| Title cards and kinetic type | `canopy-part-title`, `code-slice-hero` |
| Social, chat and UI cards | `ai-chat-reveal`, `chatgpt-exchange` |
| Code, charts, data and maps | `code-diff`, `bar-chart-race`, `data-chart` |
| 3D, shader and backgrounds | `app-showcase`, `aurora`, `blob` |

| Components: a snippet merged into your scene | Examples |
| --- | --- |
| Motion primitives and text effects | `agent-cursor`, `blur-in`, `bottom-up-letters` |
| Caption styles | `caption-clip-wipe`, `caption-editorial-emphasis` |
| Camera moves | `camera-shake`, `camera-scan-gate` |
| Product demo and UI props | `before-after-wipe`, `browser-device-stage` |
| Textures, particles and effects | `ascii-render-pass`, `grain-overlay` |

## Wiring

- Review downloaded scripts, dependencies and file changes before preview. Preserve local edits and verify IDs across repeated mounts.
- **Block**: installs to `compositions/<name>.html`. Mount it with `data-composition-src`, `data-composition-id` matching the block's own id, `data-start` and the `data-duration` you need; the snippet `add` prints is the starting point. [wiring blocks](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-registry/references/wiring-blocks.md).
- **Component**: installs to `compositions/components/<name>.html`. Copy its markup, `<style>` and script into your scene, and follow its comment block if it hooks into your timeline. [wiring components](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-registry/references/wiring-components.md).
- Take the largest unit that fits, then edit it. Keep an installed item's ids prefixed as they are, so two items can't collide.
- An item keeps its own variables; set them for one mount with `data-variable-values` on its host (`add --vars '{"title":"…"}'` writes that), and point its colour and font variables at your brand's.
- Beat-synced blocks take hit times from `npx hyperframes beats --json`: the beat times minus the mount's `data-start`.
- Install paths come from `hyperframes.json` ([install locations](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-registry/references/install-locations.md)).

## Contributing

Authoring a new block or component for an upstream PR: [contributing](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-registry/references/contributing.md), starter templates in [templates](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-registry/references/templates.md), quality bar in [component quality bar](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-registry/references/component-quality-bar.md).

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Evidence-Gated Autonomous Pipeline**: For material work, load `rules/evidence-gated-autonomous-orchestration.md`; complete evidence saturation, heterogeneous independent briefs and conference, architecture fixed point, assigned-architect OpenSpec freeze, executable swarms, integration, and adversarial verification without routine confirmation pauses.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
