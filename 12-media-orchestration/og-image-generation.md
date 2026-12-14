---
name: "OG Image Generation"
description: "Render a reviewed social preview per public route and expose matching Open Graph and X metadata in the initial HTML."
updated: "2026-12-14"
---

# Generate social preview images

Use the approved ProjectSites.dev workflow and shared @theme.tools media renderer. Build one designed preview per public route. For delivery, see the [card pipeline](og-card-pipeline.md).

## Plan the composition

- Record the route, locale, public title, short description, artwork, rights, logo, font files, color tokens and cost approval in the [media brief](SKILL.md).
- Start with approved originals. Compose the title and brand mark into the design. Keep a hero photo and its social card distinct.
- Use 1200×630 and ≤100KB for the final card. This project uses 100,000 bytes as the limit. Keep the subject, mark and text inside a tested central crop.
- Check [Meta recommendations](https://developers.facebook.com/docs/sharing/webmasters/images/) and [LinkedIn guidance](https://www.linkedin.com/help/linkedin/answer/a521928). Check the actual crop on each required surface, including X. Platforms may change previews or omit images.

## Render and encode

1. Use versioned, licensed assets. Load the exact files for each weight and script. Keep logo proportions, set image dimensions and embed the approved image bytes for reproducible builds.
2. Compose a static flex layout in [Satori](https://github.com/vercel/satori). Test the pinned version with the longest title, narrow crop, missing glyphs, mixed scripts and right-to-left content. Shorten approved copy editorially if necessary.
3. Rasterize the SVG at 1200×630 with [resvg](https://github.com/thx/resvg-js) in the build process. Flatten transparency onto the approved background. Encode JPEG with [Sharp](https://sharp.pixelplumbing.com/api-output/#jpeg) starting at quality 85 and inspect edges, gradients and text.
4. Decode the final JPEG. Check dimensions, MIME type, byte count, readability and rights. Recompose if compression damages the design. Retain the reviewed bytes, reviewer, source hashes and render settings.
5. Generate the object key with the pipeline's `cardKey` after encoding. Publish and verify that object before updating the page.

## Render and describe a route card

Adapt the [route record](../09-brand-and-content-system/per-route-metadata.md) to the social fields below. Supply `alt` from the approved image description. Validate the public canonical URL, route ownership, locale and object type against the project schema first.

```js
// Supply the pinned Satori function, a prepared PNG logo data URL and a licensed bold font.
export async function cardSvg(satori, { title, logo, font }) {
  if (typeof title !== 'string' || !title.trim() || !logo || !font?.byteLength)
    throw new Error('Missing card input');
  return satori({
    type: 'div',
    props: {
      style: {
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        width: 1200, height: 630, padding: 80, backgroundColor: '#060610',
      },
      children: [
        { type: 'img', props: { src: logo, width: 180, height: 60, style: { objectFit: 'contain' } } },
        { type: 'div', props: {
          style: { marginTop: 32, fontFamily: 'Sora', fontWeight: 700, fontSize: 56, color: '#00E5FF' },
          children: title,
        } },
      ],
    },
  }, {
    width: 1200, height: 630,
    fonts: [{ name: 'Sora', data: font, weight: 700, style: 'normal' }],
  });
}

export function socialMeta(record, key) {
  const { canonicalUrl, title, description, type, siteName, locale, alt } = record;
  for (const value of [canonicalUrl, title, description, type, siteName, locale, alt]) {
    if (typeof value !== 'string' || !value.trim()) throw new Error('Missing social field');
  }
  const page = new URL(canonicalUrl);
  if (page.protocol !== 'https:' || page.username || page.password || page.hash)
    throw new Error('Expected a public HTTPS canonical URL');
  if (typeof key !== 'string' || !/^cards\/[a-f0-9]{64}\.jpg$/.test(key))
    throw new Error('Expected a versioned card key');
  const image = new URL('/' + key, page).href;
  const properties = {
    'og:type': type,
    'og:url': page.href,
    'og:title': title,
    'og:description': description,
    'og:site_name': siteName,
    'og:locale': locale,
    'og:image': image,
    'og:image:secure_url': image,
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:type': 'image/jpeg',
    'og:image:alt': alt,
  };
  const names = {
    'twitter:card': 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:image:alt': alt,
  };
  return [
    ...Object.entries(properties).map(([property, content]) => ({ property, content })),
    ...Object.entries(names).map(([name, content]) => ({ name, content })),
  ];
}
```

## React integration

- Generate the fields in the React 19 SSR or SSG route. Pass the returned values to the shared head renderer as props. For example, inside JSX use the following expression.
- Use one metadata owner per route. Replace any default social tags so the first image and all its [structured properties](https://ogp.me/) refer to the same JPEG.

```jsx
{socialMeta(record, key).map(tag => (
  <meta key={tag.property ?? tag.name} {...tag} />
))}
```

- Keep the title, description, canonical link, app metadata, icons and accurate structured data in the existing route head. Verify unique titles and descriptions in the initial HTML before hydration.
- Use plain text for fields containing quotation marks and ampersands. Let React serialize them. Describe the image meaningfully in both image alt fields.
- Run `node 15-site-generation/validate-route-metadata.mjs <dist-dir>` from the catalog root. Compare the parsed head with the release record. The static check cannot prove the image is available.

## Failure handling

- If fonts, artwork or rendering fail, preserve the last verified release and diagnose the failed slot. For unsupported layouts follow the [browser alternative](og-card-pipeline.md#browser-alternative).
- Apply the [media release rules](build-breaking-rules.md) to generation, retries and cost. Reconcile pending jobs before retrying. Record unresolved slots and block publication of affected required cards.
- Verify the site's separate `/og.png` asset if required. A generic default cannot satisfy a route-specific preview. Repeat the checks after changes to copy, assets, fonts or rendering dependencies.
