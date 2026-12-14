---
name: suno-song-generation
description: Use when writing original bZ lyrics and Suno style prompts, selecting a generated take or checking download and publication rights.
priority: 3
triggers:
  - "suno"
  - "song"
  - "music"
  - "lyrics"
pack: "media"
paths:
  - "rules/suno-song-generation.md"
last_reviewed: 2026-12-14
superseded_by: null
---

# Suno song generation for bZ

Create original, professional music for bZ and music.megabyte.space. Keep the writing useful even when generation is unavailable. Use the approved Suno interface and respect [Suno's terms](https://suno.com/terms).

## Account and publication boundaries

- Never request browser cookies, tokens or passwords. Keep sign-in and account challenges in the user's own provider interface. Omit account details from evidence.
- If sign-in, credits or a provider checkpoint prevents generation, return the complete title, lyrics and style prompt. Mark generation pending.
- Use only authorized source material. Check the terms, plan and rights at creation and download before any [commercial use](https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription).
- Keep drafts unpublished. A [share link](https://help.suno.com/en/articles/2565761) can be forwarded. Obtain authorization before sharing or publishing.

## Choose musical references

Read the public play and share counts from `https://music.megabyte.space/api/stats` when available. Pass the `tracks` object to this local ranking helper. The threefold share weight is a creative preference.

```js
export function favorites(tracks) {
  if (!tracks || typeof tracks !== 'object' || Array.isArray(tracks)) return [];
  const ranked = [];
  for (const [id, row] of Object.entries(tracks)) {
    if (!id.trim() || !row) continue;
    const { plays, shares } = row;
    if (![plays, shares].every(n => Number.isSafeInteger(n) && n >= 0)) continue;
    const score = plays + 3 * shares;
    if (Number.isSafeInteger(score)) ranked.push({ id, score });
  }
  ranked.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return ranked.slice(0, 5).map(row => row.id);
}
```

- Match returned IDs to the approved local catalog before opening any files. Compare style notes in `src/suno-meta.ts` and authorized lyrics in `public/lyrics/`.
- If counts or files are missing, use the brief and the creative guidance below. Identify the fallback and avoid claims about current popularity.
- Borrow themes, pacing and instrumentation. Write new lines, melodies and hooks. Never copy lyrics or imitate a specific performer's voice.

## Write the draft

- Portray Brian Zalewski, Megabyte Labs, family and partners with dignity. Exclude drug references, crude material, private details and reputationally risky claims.
- Keep the “hard but holy” voice. Ground an anchor verse in a specific place and action. Let a repeated hook develop over three appearances.
- Draw from service, mercy, family legacy, intercession and self-mastery. Verify any scripture references against the intended passage.
- Try boom-bap or cinematic gospel trap at 80–140 BPM with minor harmony, a restrained 808, organ and a choir swell. Favor a natural baritone without autotune.
- Supply a title, [original lyrics](https://help.suno.com/en/articles/2415873) with labeled verses, hooks and bridge, and a 40–60 word style prompt. Deliver three distinct concepts for a standard batch unless the brief specifies a different count.

## Generate and verify

1. In Custom mode, check the selected model, title, lyrics and style. Confirm the requested quantity and available credits before submitting.
2. Verify new results in the library against this submission. If the outcome is unclear, reconcile the library before retrying. A click or balance change alone cannot identify a successful take.
3. Prefer the second take from the same generation. Check the take order and listen before downloading. If only one take is visible, report it and avoid spending more credits automatically.
4. Use the supported [download control](https://help.suno.com/en/articles/13876865) when authorized. Check the available format and download allowance. Avoid overwriting an existing file.
5. Verify that the file opens, plays and matches the chosen track. Report the title, take, format and saved path separately from publication status.
