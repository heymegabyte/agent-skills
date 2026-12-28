# AI Video Resolution Cost Policy

## Mandatory default

All AI-generated video must use **720p as both the default and maximum generation resolution**.

Never request, generate, regenerate, enhance, upscale, or incur AI inference charges for 1080p video unless the user explicitly requests **1080p** in the current request. This is a cost-control rule and is build-breaking.

## What does not count as permission

None of these phrases authorize 1080p:

- HD or high resolution
- ultra high quality, ultra-realistic, photorealistic, cinematic, prestige, HBO-level, or theatrical
- maximum quality or best available quality
- a 1080p request from an earlier task, turn, or video
- a provider default, preset, example, or existing script configured for 1080p

When resolution is unstated or described only through quality adjectives, use 720p.

## Provider and pipeline behavior

1. Set the provider request to 720p before submission.
2. If a model cannot generate at 720p, choose a comparable lower-cost model that can.
3. If no acceptable 720p option exists, stop before submission and report the constraint; do not silently use 1080p.
4. Inspect generated resolution with `ffprobe` before accepting the asset.
5. Downscale any unexpectedly larger provider response to 720p for delivery, and record that the provider ignored the requested resolution.
6. Never submit speculative duplicate generations merely to compare resolutions.

## Explicit 1080p exception

A 1080p generation is allowed only when the current user request literally and unambiguously asks for 1080p. Before submission:

- state that 1080p costs more than the 720p default;
- use the fewest necessary clips or samples;
- preserve the provider/model cost guard;
- do not carry the exception into later clips or turns unless the user repeats it.

The exception applies only to the specifically requested output. All other AI-video work remains capped at 720p.

## Scope

This rule applies to paid and subscription AI video generation, including text-to-video, image-to-video, reference-to-video, generative interpolation, and AI upscaling. It does not redefine ordinary browser viewport dimensions, screenshots, conventional non-AI video transcoding, or source footage supplied by the user.
