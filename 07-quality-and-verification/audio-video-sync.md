---
name: "Audio-Video Sync for Form Evidence"
description: "Align authorized Twilio media with Playwright recordings while preserving original evidence and timing."
updated: "2026-12-21"
---

# Audio-Video Sync Pattern

## Capture

- Confirm recording authority, consent, purpose and retention before capture. Exclude sensitive fields. Restrict access and expire derived files with their sources.
- Authenticate the stream and bind it to the authorized tenant, call and stream. Process each track separately. Do not concatenate alternating speakers.
- Validate the start format and decode each base64 payload independently. For Twilio μ-law at 8 kHz mono, 160 bytes represent 20 ms.
- Use media timestamps relative to stream start, sequence numbers and chunk IDs to detect gaps, duplicates and drift. Mark missing data explicitly. Bound buffers and remove stream state on disconnect.

## Synchronization

Finalize the recording by closing the owned browser context. Measure both start times against a common clock. Trim pre-roll or pad the later track to align timestamps. Check at least two shared events for drift. Without timing evidence, preserve separate tracks and report alignment unknown.

## Merge and verify

For already aligned, continuous, single-track input and WebM-compatible video, run in a private temporary directory. FFmpeg handles μ-law decoding.

```bash
ffmpeg -nostdin -n -i video.webm -f mulaw -ar 8000 -ac 1 -i audio.raw \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a libopus synced.webm
ffprobe -v error -show_streams -show_format synced.webm
```

Check both streams, expected duration, audible alignment and privacy before sharing. Preserve original evidence under its own retention policy. A failed merge leaves audio verification incomplete. Remove temporary files even on failure. A recording alone cannot prove server acceptance.
