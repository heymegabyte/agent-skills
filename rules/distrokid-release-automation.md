---
name: "distrokid-release-automation"
priority: 3
description: Use when preparing track credits, disclosures or a DistroKid release.
triggers:
  - "upload to distrokid"
  - "distrokid songwriter credits"
  - "distrokid album submission"
pack: "content"
---

# DistroKid release preparation and submission

Prepare verified release data automatically and confirm the submission outcome before retrying.

## Verify the release

- Match the artist, release title, version and track list against the authorized brief and the [dashboard](https://distrokid.com/mymusic/).
- Check existing uploads before starting a new one. Keep one working tab per release and record its status.
- Prepare verified fields automatically. Continue independent work when a track lacks facts and report exactly what remains unknown.
- Confirm rights to distribute each recording, composition and sample. Resolve covers and licensing separately for each track.
- Check the current [AI music policy](https://support.distrokid.com/hc/en-us/articles/41182362733715-Can-I-Upload-Music-Made-With-AI-Tools-to-DistroKid) and store rules.

## Complete every track

- Use [the upload form](https://distrokid.com/new/) to set the actual track count. Match each audio slot by track number, title and version.
- Check artwork, title, language, genre and audio against the brief. Prefer original WAV or lossless FLAC. Verify duration and channels after conversion.
- If a browser upload exceeds the tool limit, use a supported file picker. Check each filename and wait for upload completion.
- Enter each songwriter’s real name including any verified middle name. Keep performer names separate from legal songwriter credits.
- Confirm the actual producer, performer and instrument or sampler roles for each track. Resolve missing credits from the release records.
- Answer AI questions separately for music, audio and lyrics. Apply values across tracks only when all answers match, then verify every row.
- Fill controlled inputs through normal browser interactions. Blur the field and recheck after a render. A visible DOM value alone can be lost.
- Check all required fields and review any store-specific validation messages before distribution.

## Submit once and verify

1. Match each attestation to the current facts and authority to accept it. Leave unsupported declarations and unrequested paid extras unchecked.
2. Check stores, release date, currency and total. Require authorization for this release before distributing, including when the total is zero.
3. On explicit validation failure, correct the flagged fields and recheck the full summary before retrying. Stop repeated identical failures.
4. On timeout or uncertain receipt, check the dashboard and confirmation records before any retry. Avoid duplicate submissions.
5. Record the release identifier and submission status. Confirm actual store availability separately before reporting the release live.

## Historical example

- The December 2026 bz.rocks upload had 14 tracks. Brian Louis Zalewski was the songwriter in that session.
- The session used separate performer credits and AI music and audio disclosures. Recheck all fields for each new release.
- The previous form’s copy controls sometimes missed credits. Read back each row even if a bulk edit appears successful.

See `[[payments-routing]]`, `[[verification-loop]]` and `[[full-autonomy]]`.
