import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const brand = read('09-brand-and-content-system/build-breaking-rules.md');
const social = read('12-media-orchestration/social-brand-hex.md');

function contrast(foreground, background) {
  function luminance(hex) {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    const [r, g, b] = hex
      .slice(1)
      .match(/../g)
      .map((pair) => {
        const c = parseInt(pair, 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const [low, high] = [foreground, background].map(luminance).sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

test('published social surfaces preserve small text and focus contrast', () => {
  const block = social.match(/^```json\n([\s\S]+?)^```$/m);
  assert.ok(block);
  const palette = JSON.parse(block[1]);
  assert.deepEqual(Object.keys(palette).sort(), ['dark', 'light']);
  for (const { background, text, interaction, ring } of Object.values(palette)) {
    assert.ok(contrast(text, background) >= 7);
    assert.ok(contrast(interaction, background) >= 7);
    assert.ok(contrast(ring, background) >= 3);
    assert.notEqual(text.toLowerCase(), interaction.toLowerCase());
  }
  assert.equal(contrast('#FFFFFF', '#000000'), 21);
  assert.ok(contrast('#000000', palette.dark.background) < 3);
  assert.ok(contrast('#FFFFFF', palette.light.background) < 3);
  assert.ok(contrast('#FFFFFF', '#00E5FF') < 3);
});

test('keep one social workflow without modifying approved marks', () => {
  assert.match(brand, /12-media-orchestration\/social-brand-hex\.md/);
  assert.doesNotMatch(
    brand + social,
    /removeAlpha\(|SOCIAL_BRAND_HEX|validate-social-brand-hex\.mjs/,
  );
  for (const state of [':hover', ':focus-visible', ':active', 'forced-colors']) {
    assert.ok(social.includes(state), state);
  }
  assert.match(social, /text link/i);
});

test('rebuild and publishing checks preserve evidence boundaries', () => {
  for (const item of [
    'validate-brand-colors.mjs',
    'original_icon_url',
    '_source_logo.png',
    'source_primary',
    '_brand_diff.json',
    'Global Privacy Control',
    'withdrawal',
    '7:1',
    '4.5:1',
  ]) {
    assert.ok(brand.includes(item), item);
  }
  assert.doesNotMatch(brand, /validate-(?:logo|testimonial|cookie|schema|voice)-[\w-]+\.mjs/);
});

test('team profiles use the same artwork and fallback rules', () => {
  const team = read('15-site-generation/build-breaking-rules.md');
  const field = team.split('\n').find((line) => line.startsWith('- **Social links**'));
  assert.match(field, /12-media-orchestration\/social-brand-hex\.md/);
  assert.doesNotMatch(field, /brand-hex hover/);
});
