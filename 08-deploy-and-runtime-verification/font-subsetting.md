---
name: "Font Subsetting"
version: "2.0.0"
updated: "2026-12-14"
description: "Build self-hosted WOFF2 subsets from reviewed text, verify glyph coverage, fingerprint assets and enforce the font budget."
---

# Font subsetting

## Collect the text for each face

- Check redistribution, modification, naming and notice requirements for the exact font version. Retain license files and pin the source and tools.
- Gather actual text for every locale, including headings, amounts, punctuation, validation messages and dynamic states. Add expected input characters and preserve the normalization forms used at runtime.
- Include an appropriate fallback stack for open-ended content. Route unsupported scripts to reviewed companion faces. Check shaping, marks, ligatures and emoji sequences visually.
- A crawl can supplement the corpus. An ASCII list alone omits accents, typographic punctuation and currency symbols.

## Build and inspect WOFF2

Run in a fresh directory with FontTools and Brotli installed in the same locked environment. Supply a static regular Sora source and UTF-8 corpus in `text.txt`. This example treats line breaks and tabs as separators.

```bash
pyftsubset Sora-Regular.ttf --text-file=text.txt --no-ignore-missing-unicodes \
  --layout-features='*' --flavor=woff2 --output-file=face.woff2
```

Reopen the output and bind its best Unicode map to the exact bytes. Use the same directory for the remaining build steps.

```python
from fontTools.ttLib import TTFont
from pathlib import Path
import hashlib, json

path = Path("face.woff2")
with TTFont(path) as font:
    if font.flavor != "woff2" or not font.getBestCmap():
        raise ValueError("Expected WOFF2 with a Unicode map")
    evidence = {"digest": hashlib.sha256(path.read_bytes()).hexdigest(),
                "cmap": sorted(font.getBestCmap())}
Path("coverage.json").write_text(json.dumps(evidence), encoding="utf-8")
```

## Generate matching CSS, preloads and paths

Save as `fonts.mjs` in the Node build. Use the approved face ID matching the file's real weight. The single-face example requires direct mappings for its corpus. Review complex scripts separately.

```js
import { createHash } from 'node:crypto';

const faces = new Map([
  ['sora400', ['Sora', 400]], ['sora500', ['Sora', 500]],
  ['grotesk600', ['Space Grotesk', 600]], ['grotesk700', ['Space Grotesk', 700]],
  ['mono400', ['JetBrains Mono', 400]],
]);

export function face(id, text, { bytes, digest, cmap }, critical = false) {
  if (!faces.has(id) || typeof text !== 'string' || !text.trim()) throw Error('Invalid face');
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw Error('Stale map');
  const mapped = new Set(cmap);
  const required = new Set(Array.from(text.replace(/[\t\r\n]/g, ''), c => c.codePointAt(0)));
  const ranges = [...required].sort((a, b) => a - b).map(cp => {
    const value = 'U+' + cp.toString(16).toUpperCase();
    if (!mapped.has(cp)) throw Error('Missing ' + value);
    return value;
  });
  const [family, weight] = faces.get(id);
  const url = '/fonts/' + digest + '.woff2';
  const css = `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};
    src:url("${url}") format("woff2");font-display:swap;unicode-range:${ranges.join(',')};}`;
  const preload = critical
    ? `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin>`
    : '';
  return { url, css, preload, size: bytes.byteLength };
}

export function manifest(assets) {
  const files = new Map(assets.map(asset => [asset.url, asset.size]));
  if (!files.size || [...files.values()].reduce((a, b) => a + b, 0) > 100000) {
    throw Error('Invalid font budget');
  }
  return files;
}
```

```js
import { readFileSync, writeFileSync } from 'node:fs';
import { face, manifest } from './fonts.mjs';

const asset = face('sora400', readFileSync('text.txt', 'utf8'), {
  ...JSON.parse(readFileSync('coverage.json', 'utf8')),
  bytes: readFileSync('face.woff2'),
}, true);
const files = manifest([asset]);
writeFileSync('fonts.json', JSON.stringify([...files]));
writeFileSync('fonts.css', asset.css);
console.log(asset.preload, asset.url);
```

Aggregate all release faces before calling `manifest`. Emit every declaration, deduplicate preloads by URL and preload only measured first-view essentials. Match the final URL and anonymous CORS mode, including same-origin preloads.

## Fontsource alternative

In a React and Vite application, install locked Fontsource packages and import their CSS once at the entry point. Use this path instead of declaring the same faces twice.

```js
import '@fontsource-variable/sora';
import '@fontsource-variable/space-grotesk';
import '@fontsource/jetbrains-mono/400.css';
```

Confirm the actual family names, variable axes, scripts and formats from the installed stylesheets. Point preloads at final build assets. Test emitted files against the same corpus and budget.

## Publish to R2

Upload each artifact at its generated key before deploying references. Use the configured bucket, verify the bytes and retain older keys for rollback. Only fingerprinted public fonts should receive long immutable caching.

```bash
key=$(node --input-type=module -e "import fs from 'node:fs'; console.log(JSON.parse(fs.readFileSync('fonts.json','utf8'))[0][0].slice(1))")
npx wrangler r2 object put "${BUCKET:?}/${key:?}" --file face.woff2 --remote \
  --content-type font/woff2 --cache-control "public, max-age=31536000, immutable"
```

## Serve through a same-origin Worker

Keep this helper in the Worker, separate from the Node build. Load `new Map(entries)` from the shipped manifest and pass the request pathname and the R2 binding from the font route.

```js
export async function serve(bucket, files, path) {
  const fail = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (!files.has(path)) return fail(404);
  const object = await bucket.get(path.slice(1));
  if (!object || object.size !== files.get(path)) return fail(502);
  return new Response(object.body, { headers: {
    'Content-Type': 'font/woff2',
    'Cache-Control': 'public, max-age=31536000, immutable',
  } });
}
```

For another origin, configure matching CORS responses and verify the anonymous font fetch. Compare the served hash with the manifest path before release. Equal length alone cannot prove identity.

## Measure the result

- The example caps unique font artifacts at 100,000 bytes. Inspect actual cold-cache font requests by route and locale separately. Investigate duplicate transfers and unused preloads.
- Drop unused weights or compare a variable face against the required static cuts. Preserve required text coverage and check layout shift during the fallback swap.
- Test with a clean browser profile. Verify network responses, rendered faces, localized samples and blocked-font fallback. A successful font loading check alone cannot establish glyph coverage.
