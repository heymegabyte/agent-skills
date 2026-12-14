---
name: "compression-pipeline"
description: "Preserve approved originals, encode and measure responsive assets, then check the rendered result."
updated: "2026-12-14"
---

# Compression pipeline

## Choose dimensions and formats

- Start with authorized originals in `_media_slots.json`. Keep immutable masters and attribution. Approve any crop before resizing and inspect the subject at real display widths.
- Choose candidate widths from measured layout slots and device density. For a 16:9 hero consider 1920×1080 desktop and 960×540 mobile. For a different mobile crop use art direction with its own dimensions.
- For portraits prefer 400×400px or larger originals at about 200px display width. For article headers check a 1200×675 source. Keep branded social cards at 1200×630.
- Preserve approved vector logos. Optimize trusted SVG copies with SVGO while retaining viewBox, accessible names and referenced IDs. Compare rendered results at small sizes.
- Keep exact raster marks in lossless PNG. Palette reduction with pngquant can change pixels. Verify actual favicon sizes including 16/32/48px ICO and separate 180/192/512px PNG assets against the site plan.

## Python still-image encoder

Use recent Pillow with WebP support for approved, single-frame sRGB inputs. The example preserves alpha and fits inside a width and height limit. Pass a fresh destination directory per asset version.

```python
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageOps

LIMITS = {"hero": 150_000, "image": 200_000, "card": 100_000,
          "feature": 100_000, "icon": 20_000, "thumbnail": 30_000}

def optimize_image(source, destination, category, box):
    limit = LIMITS[category]
    if len(box) != 2 or any(type(n) is not int or n <= 0 for n in box):
        raise ValueError("Expected positive integer dimensions")
    with Image.open(source) as original:
        if getattr(original, "n_frames", 1) != 1 or original.mode not in ("RGB", "RGBA", "L", "LA", "P"):
            raise ValueError("Review source separately")
        alpha = "A" in original.getbands() or "transparency" in original.info
        image = ImageOps.exif_transpose(original).convert("RGBA" if alpha else "RGB")
        image.thumbnail(box, Image.Resampling.LANCZOS)
        fallback = ("png", "PNG", {}) if alpha else ("jpg", "JPEG", {"quality": 80})
        outputs = {}
        for suffix, codec, options in [("webp", "WEBP", {"quality": 80}), fallback]:
            stream = BytesIO()
            image.save(stream, codec, **options)
            data = stream.getvalue()
            if not 0 < len(data) <= limit:
                raise ValueError(f"{suffix} requires {len(data)} bytes, limit {limit}")
            outputs[suffix] = data
    folder = Path(destination)
    folder.mkdir(parents=True, exist_ok=False)
    for suffix, data in outputs.items():
        with (folder / f"image.{suffix}").open("xb") as out:
            out.write(data)
    return image.size, {suffix: len(data) for suffix, data in outputs.items()}
```

- Check input bytes, pixel count and color profile against the approved processing limits first. Reject unknown categories. Do not publish partial results if any write fails.
- Verify every stored derivative by decoding and comparing dimensions, orientation, transparency and content against the approved source. Use the [variant pipeline](image-optimization.md) for additional widths and AVIF.

## Budgets and compression review

- Use decimal KB. Enforce ≤200KB per image, ≤150KB per hero, ≤500KB of images per page and ≤100KB per preview card. The example proposes smaller targets for features, icons and thumbnails.
- Compare WebP, AVIF and the fallback at actual display sizes. Inspect gradients, text, skin tones, transparent edges and details. Adjust encoder settings or dimensions when required.
- Measure cold-cache transfers per viewport including below-fold images. Record selected URLs and inspect the network trace for duplicate requests. A zero `transferSize` can indicate a cached or cross-origin response with restricted timing data.
- For an approved MP4 try FFmpeg with libx264, CRF 28 for ambient motion or 26 for feature footage and `-movflags +faststart`. Measure the actual file against the approved video budget. Initial targets are 2MB and 5MB respectively.
- Check a static poster under reduced motion, muted inline ambient playback, controls, captions and audio descriptions as applicable. Follow the [release rules](build-breaking-rules.md).

## Responsive delivery and layout stability

Expose the LCP image in initial HTML. This example assumes a full-width slot capped at 960 CSS pixels and verified 16:9 candidates. Set layout width to 100% with a 960px maximum and automatic height.

```html
<picture>
  <source type="image/avif" srcset="/hero-960.avif 960w, /hero-1920.avif 1920w"
          sizes="(max-width: 960px) 100vw, 960px">
  <source type="image/webp" srcset="/hero-960.webp 960w, /hero-1920.webp 1920w"
          sizes="(max-width: 960px) 100vw, 960px">
  <img src="/hero-960.jpg" width="960" height="540" alt="Sunlight crosses a cedar workshop"
       loading="eager" fetchpriority="high">
</picture>
```

- Use contextual alt text or an empty alternative for decoration. Preserve real intrinsic dimensions. Check the crop wherever `object-fit: cover` is used.
- Lazy-load offscreen content. Preload only for late discovery, match the browser’s candidates and verify one request. Check on-demand transformation support and cost in the [delivery guide](image-optimization.md).

## Check rendered images with Playwright

Set the project base URL and wait for the expected page state. Exercise this check in each viewport project on routes with required images. Adapt the locator and expected count to the approved slot list.

```typescript
import { expect, test } from '@playwright/test';

test('decode the visible homepage images', async ({ page }) => {
  await page.goto('/');
  const images = page.locator('main img:visible');
  await expect(images.first()).toBeVisible();
  const count = await images.count();
  for (let i = 0; i < count; i++) {
    const image = images.nth(i);
    await image.scrollIntoViewIfNeeded();
    const result = await image.evaluate(async (el: HTMLImageElement) => {
      await el.decode();
      return { url: el.currentSrc, width: el.naturalWidth, height: el.naturalHeight };
    });
    expect(result.url).toBeTruthy();
    expect(result.width, result.url).toBeGreaterThan(0);
    expect(result.height, result.url).toBeGreaterThan(0);
  }
});
```

Compare `currentSrc` with the expected manifest. Check background images, deferred states, sliders and hidden panels separately after activation. Record request failures, route, viewport and screenshots at all six sizes.
