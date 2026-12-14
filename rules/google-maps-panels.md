---
priority: 3
pack: "website-build"
name: google-maps-panels
description: Prefer a Google Maps panel for approved public locations. Keep a readable address and a directions link available independently.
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

For an approved public location, show a readable address alongside a map or directions link.

## The rule

- Embed only approved public addresses when consent and site policy permit. Keep private delivery and booking addresses out of third-party embeds and URLs.
- For a fixed location, use Google Maps → Share → Embed a map → Copy HTML. For dynamic embeds use the Maps Embed API with an appropriately restricted key.
- Without an approved embed, use a direct Maps URL (`https://www.google.com/maps/search/?api=1&query=<encoded-public-address>`) for public locations.
- Style the surrounding panel. Leave attribution, controls and map colors visible and unobstructed.
- Allow only the selected embed origin in `frame-src`. Check the response that serves the page. Worker responses need their own CSP, while static assets can use `_headers`.
- **A11y + resilience:** `loading="lazy"` + a `title`; the address is ALWAYS also present as real text (the map is enhancement, never the only source). Guard empty/blank addresses (render nothing).

## Anti-patterns

- Loading a map before consent, relying on undocumented iframe URLs, or hiding map controls with overlays.
- Forgetting the `frame-src` CSP entry → the map renders blank with a console CSP violation.

## Cross-links

- `[[image-quality]]` · `[[gorgeous-by-default]]` · `[[quality-metrics]]` (frame-src / CSP) · `[[cloudflare-native-provisioning]]` (keyless-first).
