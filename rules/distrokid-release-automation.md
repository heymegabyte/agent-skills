---
name: "distrokid-release-automation"
priority: 3
triggers: []
pack: "content"
---

# DistroKid Release Automation — Full Auto-Fill, Endorsements, Producer/Sampler, Submit

How to automate a DistroKid upload/release end-to-end at `distrokid.com/new/` (Brian directive 2026-12-14).
Do ALL of this automatically — never leave it half-filled or wait for the human to fix fields.

## Songwriter / real-name (every release, every track)

- **Always fill the full legal name: First = `Brian`, Middle = `Louis`, Last = `Zalewski`.** DistroKid's
  songwriter row has a **middle-name field** (`songwriter_real_name_first1` / a middle field / `..._last1`) —
  fill the middle name `Louis`, don't leave it blank (the old Brian/Zalewski-only fill was incomplete).
- Use "Copy these songwriters to all tracks on this album" so every track inherits it.

## Legal endorsements — auto-check ALL required

- **Automatically select/check EVERY legal endorsement/agreement checkbox DistroKid requires** (rights
  attestation, "not a cover unless marked", terms/agreements, store-specific acknowledgements). These are
  mandatory gates — check them all so the release can be submitted.

## Submit → resolve flagged issues → submit again (the two-pass flow)

1. Fill the whole page (album title, track titles, artwork, genre/language, songwriter+middle name, AI
   disclosure, audio) then **click submit/distribute**.
2. DistroKid then flags remaining **issues** that block distribution — RESOLVE them automatically:
   - **Set the Producer = `Brian Louis Zalewski`** and the **Sampler = `Brian Louis Zalewski`** on the
     tracks/prompts that ask "who produced / who sampled this?".
   - Fill any other flagged required field with the correct known value (name, role, rights).
3. **Submit again** — after resolving the flagged issues the release should go through. Do this whole
   loop automatically; only a genuine paid/irreversible confirmation or a missing credential pauses.

## AI disclosure (already standard)

- On the "Does this song include AI-generated music, vocals, or lyrics?" prompt: **Yes** → check
  **Music (composed by AI)** + **All of the audio (performed by AI)**, leave Lyrics unchecked (Brian's own),
  and **Apply these selections to all songs on this release**.

## Mechanics (from the bz.rocks Dec-2026 sessions)

- `/new/` state is **client-side per-tab** → multiple `/new/` tabs fill independently (parallelize albums).
- Set `[name=howmanysongs]` = N (dispatch `change`) → generates N track rows with per-row DKID field names
  (`title_<dkid>`, `ai_gate_<dkid>`). Fill the 14 `input[name^=title_]` in DOM order = track order.
- Map each audio slot by the TRACK TITLE probe (`input[name=file]` index = track order), never blind position.
- **FLAC-shrink WAVs to <50MB** (`ffmpeg -compression_level 8`, lossless, DistroKid-legal) so EVERY file
  uploads via browsermcp `upload :nth-match(input[name=file],N) /abs.flac` — avoids the native-picker entirely
  (a 53MB WAV → ~32MB FLAC). browsermcp `upload` has a ~50MB buffer cap; native-picker (cua-driver) is the
  fallback only for genuinely-huge files.

### ⚠️ React controlled inputs — plain `.value` is SILENTLY IGNORED (the #1 gotcha, proven 2026-12-14)

- DistroKid's credit fields (`producer-name`, `performer-name`, `songwriter_real_name_{first,middle,last}N`,
  the role `<select>`s) are **React-controlled**. Setting `el.value = x` + dispatching `input`/`change` updates
  the DOM visually but **NOT React's state → validation still reports the field empty**. You MUST use the
  **native setter**: `Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(el,v)`
  (and `HTMLSelectElement.prototype` for selects), THEN dispatch `input`+`change`. (The album-title + genre +
  language + the AI-disclosure radios/checkboxes tolerate plain `.value`; the CREDIT fields do not.)
- **Songwriter must be filled PER-TRACK** — the "Copy these songwriters to all tracks" button does NOT reliably
  propagate (nor does "Copy this performer to all"). Native-set all 14: `songwriter_real_name_first1..14`=`Brian`,
  `middle1..14`=`Louis`, `last1..14`=`Zalewski`.

### The real submit → resolve → submit flow (proven 2026-12-14, 14-track album)

1. Fill everything, then click `#doneButton` ("Done"). A **"Validation Errors"** modal lists per-track issues.
2. Resolve each class, native-setter, re-click Done, repeat. Order seen: **Producer** (`producer-name`=`Brian
   Louis Zalewski`, role select=`Producer`) → **Performer** (Apple Music also requires a performer credit:
   `performer-name`=`bZ`, role=`Singing & vocals` — there's no "Lead vocals" option) → **Songwriter** per track.
3. When field validation passes the modal becomes **"check these boxes"** → scroll to **"Important checkboxes
   (mandatory)"** (6 attestations: YouTube-Music ack, capitalization ack, no-promo-services, "I recorded this
   music & am authorized…", "not using any other artist's name…", + the Distribution Agreement) — check ALL 6
   (all true for Brian's original music; the €-priced Discovery Pack / Store Maximizer / DistroVid / Loudnorm /
   Leave-a-Legacy are PAID upsells → leave UNCHECKED).
4. Final Done → upload-progress screen ("Looks good? 🎉", per-track %) → auto-redirects to
   `/new/done/?albumuuid=<UUID>` = **"Hooray, your music is on its way!"** = SUBMITTED + distributing. On the
   DistroKid unlimited plan the total is **€0.00** (no payment wall) — so the final submit is free + completes
   automatically (per `[[full-autonomy]]`, a €0.00 submit Brian explicitly authorized is not a paid-pause).

Cross-links: `[[payments-routing]]` (Stripe for money flows — DistroKid is the distributor, not a payment rail),
`[[verification-loop]]`, `[[full-autonomy]]` (auto-resolve + submit, don't stall on fillable fields).
