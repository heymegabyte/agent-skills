---
name: "notebooklm-pipeline"
description: "Plan approved two-host audio, infographic panels and explainer video from cited research. Check costs, accessibility, delivery and syndication."
updated: "2026-12-14"
---

# NotebookLM-style media pipeline

Use this workflow when the brief calls for a podcast, infographic gallery or explainer. Record which tools actually created the work. Claim NotebookLM provenance only with evidence.

## Plan before page assembly

- Reconcile approved originals and reuse rights first. Verify publication rights, source attribution, consent, planned placement and audience for every derivative.
- Join `_notebooklm.json` to `_media_slots.json` by slot ID. Preserve the route, topic, dimensions, aspect, required status, cost limit, review floor and distinct panel IDs.
- Keep source material, internal decisions, charges and job identifiers private. Publish only approved files and metadata.
- Use this synthetic planning example. Confirm required items against the project brief. Empty outputs remain unresolved.

```json
{
  "podcast": {
    "slot_id": "about-audio", "route": "/about", "required": true,
    "host_a": { "voice_id": "voicekit-sage" },
    "host_b": { "voice_id": "voicekit-river" },
    "status": "planned", "attempts": 0, "filled_score": null,
    "audio_url": null, "transcript_url": null, "rss_guid": null
  },
  "infographic": {
    "slot_id": "about-gallery", "route": "/about", "required": true,
    "status": "planned", "attempts": 0, "filled_score": null,
    "panels": [
      { "panel_id": "chart", "source": "approved-data" },
      { "panel_id": "process", "source": "verified-steps" },
      { "panel_id": "illustration", "source": "licensed-artwork" }
    ]
  },
  "explainer_video": {
    "slot_id": "home-explainer", "route": "/", "required": false,
    "status": "planned", "attempts": 0, "filled_score": null,
    "cf_stream_uid": null, "poster_url": null, "captions_vtt_url": null
  }
}
```

## Authorize each attempt

- Check the deployed adapter, account entitlement, available voices, supported formats and current rate card. Keep service credentials in the server environment. Verify each integration separately.
- Charge generation, retries, hosting, delivery and derivatives to the agreed budget. Check `NOTEBOOKLM_DAILY_BUDGET` and applicable image limits. Missing rates or authorization stop paid work.
- Use integer units fine enough for the billing currency. Round worst-case quotes up. Credits and quotas need separate verification. A daily `_notebooklm_daily.json` export is a report.
- Inside one ledger transaction, read authoritative balances, evaluate the decision and atomically reserve against both limits. Persist the operation ID and increment attempts before dispatch. Prevent concurrent reuse of the same attempt.

```js
export function canReserve({ authorized, status, attempts, quote, site, daily }) {
  const amount = value => Number.isSafeInteger(value) && value >= 0;
  if (authorized !== true || !amount(quote) || quote === 0) return false;
  if (!amount(attempts) || attempts >= 3) return false;
  if (status !== (attempts === 0 ? 'planned' : 'retryable')) return false;
  return [site, daily].every(balance =>
    balance && [balance.limit, balance.charged, balance.pending].every(amount)
      && balance.charged <= balance.limit
      && quote <= balance.limit - balance.charged - balance.pending
  );
}
```

- The example is a pure precondition. Enforce any stricter project limits before use. Apply the [media release rules](build-breaking-rules.md) ceiling of three attempts per artifact across all providers, including the initial request.
- Check both HTTP and provider results. Persist job IDs. Deduplicate callbacks and settle each reservation once against actual charges. Keep timed-out requests pending until reconciled.
- Only confirmed transient failures may become `retryable`. Bound waiting and backoff. Stop on policy rejection, missing rights or exhausted limits. Record any paid partial output.

## Produce a two-host episode

- Prepare `_podcast_source.md` from approved `_research.json`, `_corpus.json` and verified `_pdf_facts.json`. Map each number and quotation to its source. Keep unsupported claims out of the script.
- Script distinct questions and answers. Verify brand names, pronunciations, dates, products and claims. Use the [provider policy](../rules/agent-provider-policy.md) for drafting. Only send approved source excerpts.
- Use VoiceKit through the project's verified `@theme.tools/media-video` adapter. Check `buildVoiceKitPodcastStudioRequest` against the installed version and actual account before invoking it.
- Confirm two distinct, licensed voices. Treat Sage and River as proposed identifiers. If unsupported, record the gap. Obtain approval before changing supplier or voices.
- Disclose synthetic hosts and generated content clearly in the recording, player and show and episode metadata. Follow [Apple’s content rules](https://podcasters.apple.com/support/891-content-and-subscription-guidelines) for Apple distribution.
- Export an approved MP3 or AAC with measured duration, bytes and MIME type. Listen through the complete mix for abrupt cuts, distorted speech and speaker errors. Verify chapter offsets against the final recording.
- On `/about` provide user-initiated playback, native controls and a complete adjacent transcript with speakers and meaningful sounds. Test pause, seek, volume and reading access with scripting disabled.

## Publish a feed when approved

- Serve one canonical `/podcast.xml` as UTF-8 RSS 2.0. With Hono and D1, select published episodes only, newest first with a stable tie-breaker. Fail on query errors and preserve the previous valid feed.
- Use an XML serializer for text and attributes. Verify the parsed feed, language, current category, explicit flags, show artwork, publisher and dates against the actual content.
- Assign immutable episode GUIDs and unique enclosure URLs. Check the final byte length against the enclosure and MIME type. Verify HEAD and ranged GET playback. Avoid expiring links.
- For Apple RSS show artwork, use an opaque square JPEG or PNG from 1400 to 3000 pixels per side, preferably 3000. Verify delivery from the public host.
- When supplied, associate `podcast:transcript` and `podcast:chapters` with the actual delivered formats. Verify WebVTT cue timing, chapter order, language and links.
- This abbreviated item illustrates correspondence with the page. Declare the `itunes` and `podcast` namespaces on the feed root when integrating it.

```xml
<item xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0">
  <title>Reading a trail map</title>
  <description>Two synthetic hosts explain the map legend.</description>
  <guid isPermaLink="false">urn:uuid:e5285c45-8c7d-4221-9842-bc8f50be79ca</guid>
  <pubDate>Mon, 05 Jan 2026 12:00:00 GMT</pubDate>
  <enclosure url="https://example.org/map.mp3" length="1200000" type="audio/mpeg"/>
  <itunes:duration>75</itunes:duration>
  <podcast:transcript url="https://example.org/map.vtt" type="text/vtt" language="en"/>
  <podcast:chapters url="https://example.org/map.json" type="application/json+chapters"/>
</item>
```

### Page metadata

Use real canonical URLs, dates, duration and transcript text. This shortened example links the episode to its series. Replace the excerpt with the full verified transcript.

```json
[
  {
    "@context": "https://schema.org", "@type": "PodcastSeries",
    "@id": "https://example.org/about#show", "name": "Trail lessons",
    "description": "Two synthetic hosts teach map reading.",
    "webFeed": "https://example.org/podcast.xml"
  },
  {
    "@context": "https://schema.org", "@type": "PodcastEpisode",
    "name": "Reading a trail map", "datePublished": "2026-01-05T12:00:00Z",
    "description": "Two synthetic hosts explain the map legend.",
    "duration": "PT1M15S", "partOfSeries": { "@id": "https://example.org/about#show" },
    "associatedMedia": {
      "@type": "AudioObject", "contentUrl": "https://example.org/map.mp3",
      "encodingFormat": "audio/mpeg", "transcript": "Sage and River are synthetic hosts."
    }
  }
]
```

### Directory submission

- Check ownership, public contact details, artwork and feed validation with the publisher. Obtain explicit authorization for each directory and any cross-posting.
- Use the current publisher workflow for Apple Podcasts Connect, Spotify for Creators, YouTube Studio or another approved directory. Confirm region and format eligibility first.
- Record directory, timestamp, URL and status in `_podcast_directories.json`. Distinguish submitted, accepted and publicly playable. Verify updates before notifying the owner through an authorized channel.

## Render the infographic gallery

- For a planned three-panel gallery, use a comparable data series, a verified process and approved artwork. Map each panel to its source, rights, description and final bytes.
- Keep values, dates, denominators and units together. For a bar chart, use a zero baseline, readable scales and comparable units. Render a versioned Vega-Lite specification with the installed compiler and compare output to the data.
- Follow the [media brief](SKILL.md) for artwork gaps. Verify labels after export and keep essential text readable in HTML. Check that diagrams reflect the actual order and branching.
- Provide captions, meaningful alternatives and a data table or equivalent explanation. Test zoom, keyboard navigation, dialog dismissal and focus return. Ensure color is never the only cue.

## Deliver the explainer

- Verify `_video_script.md` against cited claims. Match narration and visuals to the approved intent, audience and duration. Check narrator consent and license before production.
- Prefer approved original footage. Confirm the chosen renderer accepts the current format, duration and audio track. A decorative hero loop cannot satisfy an explainer requirement.
- For Cloudflare Stream, upload approved bytes or supply a permitted source URL. Store the returned UID separately from the customer code. Check for conversion errors and wait for `readyToStream` true, state `ready` and 100% completion.
- Use the [supported player](https://developers.cloudflare.com/stream/viewing-videos/using-the-stream-player/) after the hero when planned. Verify a descriptive player title, poster, controls, reviewed WebVTT captions, transcript and description of essential visuals.
- Compare `_videos.json`, visible descriptions and `VideoObject` with measured duration, thumbnail, publication date and working embed URL. Include `contentUrl` only for an actual available media resource.
- Check each `Clip` start and end against the recording. Test direct chapter links through the actual player. Verify captions and chapters after any edits.

## Release evidence

- Check each approved route from the homepage at all six viewports. Test keyboard operation, slow media, refused consent, unavailable providers, reduced motion and no-script alternatives.
- Require at least 8/10 relevance, positive subject match and any stricter floor. Preserve reviewer, placement, source, digest, cost and evidence. Recheck after content or asset changes.
- Unresolved required slots block release. Record causes, attempts and evidence in `_unfillable_slots.json`. Remove omitted optional players, links and metadata together.
- Verify the actual tools shipped in the project. Record browser traces, playback observations, feed parsing and metadata checks separately. A successful job ID alone cannot establish delivery.
