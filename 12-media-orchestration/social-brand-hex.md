---
name: "social-brand-hex"
description: "Verify social link destinations, permitted artwork, surface colors, accessible names and interactive states."
updated: "2026-12-14"
---

# Social link colors and artwork

Use one reviewed record per destination across headers, footers, contact tiles, sharing tools and social proof. Check installed React exports in `@theme.tools/ui` and theme tokens before adding styles.

## Platform records

- Keep a stable key, display name, approved HTTPS destination, account owner, official kit URL, usage terms, review date, approved assets per surface and allowed colors. Keep artwork separate from UI tokens.
- Validate imported `_research.json.social[]` against the project's schema. Compare the parsed hostname and account to the approved destination. Check redirects and distinguish profile, share and sign-in actions.
- Map the legacy key `twitter` to `x` for new display. Preserve historical copy and protocol keys. Handle email, phone and RSS as separate contact or feed actions.
- Block unknown destinations. For a verified profile with no permitted mark, use a text link if allowed. Avoid implying partnership or endorsement.

## Artwork by platform

- Use the [X toolkit](https://about.x.com/en/who-we-are/brand-toolkit) and [GitHub logo guidance](https://github.com/logos) for approved variants, spacing and backgrounds. Avoid recoloring the artwork on hover.
- Check [TikTok's guidelines](https://developers.tiktok.com/docs/en/getting-started-design-guidelines) and the [Instagram brand kit](https://about.meta.com/brand/resources/instagram/instagram-brand/) for the actual use. Omit invented glitch shadows and CSS gradient reconstructions.
- Repeat the check for Facebook, LinkedIn, YouTube, Pinterest, Discord, Threads, Bluesky, Mastodon, Reddit, Slack, WhatsApp, Telegram, Snapchat, Twitch, Vimeo, Spotify, Apple Music, Medium, Substack and Patreon when present. Retain reviewed provider hex values only for uses the kit allows.

## Example surface tokens

These sample sRGB hex values style opaque link surfaces, text and keyboard indicators. A mark retains its authorized colors. Measure it separately against its backing.

```json
{
  "dark": { "background": "#060610", "text": "#FFFFFF", "interaction": "#00E5FF", "ring": "#00E5FF" },
  "light": { "background": "#FFFFFF", "text": "#060610", "interaction": "#00465A", "ring": "#00465A" }
}
```

## Apply the states

Bind the four values to scoped `--social-*` tokens through the shared theme. Keep the outline over the tested surface with enough surrounding padding. Use a separate image for fixed-color artwork.

```css
.social-link {
  background-color: var(--social-background);
  color: var(--social-text);
  text-decoration: underline;
}
.social-link:is(:hover, :focus-visible, :active) {
  color: var(--social-interaction);
  text-decoration-thickness: 0.15em;
}
.social-link:focus-visible {
  outline: 3px solid var(--social-ring);
  outline-offset: 3px;
}
@media (forced-colors: active) {
  .social-link:focus-visible { outline-color: Highlight; }
}
```

## Accessible names

- Prefer visible text such as “Visit Example on GitHub” with a decorative image using empty alt. Keep visible words in the accessible name.
- Give an icon-only link the equivalent accessible name and hide redundant SVG content from assistive technology. Use “Share this article on X” for a share action.

## Release checks

- Check every placement and theme at six viewports. Inspect the accessibility tree, Tab order, Enter activation, touch and final URL. Verify visible, unclipped focus and a usable target at zoom.
- Compare default, hover, keyboard focus and active states in normal and forced colors. Require a non-color cue, including on icon-only controls. Use a persistent label or a border change if underline has no text to decorate.
- Check 7:1 for text up to 14px, 4.5:1 for essential mark detail and at least 3:1 for required state cues against adjacent colors. Save the worst ratio and screenshot. Recheck after palette or kit changes.

## Regression example

A black X mark disappears on the dark sample surface. Select an authorized light variant, an approved contrasting backing or a text link. Verify the result in the rendered component before release.
