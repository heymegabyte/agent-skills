---
priority: 3
pack: "website-build"
name: google-maps-panels
description: Use when adding a Google Maps panel or directions link for an approved public address with a text fallback.
triggers:
  - google maps
  - map embed
  - address panel
  - location map
  - place iframe
  - show the address on a map
  - contact page map
  - confirm page address
---

# Google Maps panels for approved public locations

Keep the address readable without scripts, consent or a working iframe. Render nothing for a blank address. Keep private booking and delivery locations out of third-party links, embeds and telemetry.

## Directions

Use a [Maps directions URL](https://developers.google.com/maps/documentation/urls/get-started) for an approved public location. Let the visitor choose their starting point. Keep the address as text if the encoded URL exceeds 2,048 characters.

```js
export function directions(address, approved) {
  if (approved !== true || typeof address !== 'string' || !address.trim()) return null;
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', address.trim());
  return url.href.length <= 2048 ? url.href : null;
}
```

## Optional map

- Load only when consent and site policy permit. Before approval, omit the iframe entirely. Lazy loading alone still sends requests.
- For a fixed address use Share → Embed a map → Copy HTML. For dynamic addresses use the [Maps Embed API](https://developers.google.com/maps/documentation/embed/embedding-map) with site and API restrictions.
- Give the iframe a location-specific `title` and `loading="lazy"`. Keep attribution and controls visible. Verify the site's referrer policy supports the approved embed.
- Limit `frame-src` to approved origins. Check the actual page response. Set headers on Worker responses directly and use `_headers` for static assets.
- Test blocked frames, declined consent, keyboard navigation and an address containing punctuation. Confirm the final destination.

See `[[quality-metrics]]`, `[[image-quality]]`, `[[gorgeous-by-default]]` and `[[cloudflare-native-provisioning]]`.
