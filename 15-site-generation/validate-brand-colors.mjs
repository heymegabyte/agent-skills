#!/usr/bin/env node
// Usage: node validate-brand-colors.mjs <build-dir>
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { differenceCiede2000 } from 'culori';
import { inspectDocument } from './_offline-document.mjs';
import { dominantColors, readPng } from './_visual-evidence.mjs';

const build = resolve(process.argv[2] || '.');
const delta = differenceCiede2000();
function check(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  const brand = JSON.parse(readFileSync(join(build, '_brand.json'), 'utf8'));
  for (const field of [
    'primary',
    'secondary',
    ...('source_primary' in brand ? ['source_primary'] : []),
  ]) {
    check(
      typeof brand[field] === 'string' && /^#[a-f\d]{6}$/i.test(brand[field]),
      'Invalid hex color for ' + field,
    );
  }
  check(
    typeof brand.color_source === 'string' && brand.color_source.trim(),
    'Missing color_source',
  );
  const extraction = brand.color_source === 'logo_vision_extraction';
  const hasLogo = Boolean(brand.logo?.original_url || brand.logo?.original_icon_url);
  check(
    !hasLogo || brand.color_source.trim().toLowerCase() !== 'industry_default',
    'Logo supplied with industry_default',
  );
  if (extraction) {
    check(
      Number.isFinite(brand.confidence) && brand.confidence >= 0.7 && brand.confidence <= 1,
      'Logo extraction confidence must be between 0.7 and 1',
    );
  }
  const index = ['dist/index.html', 'index.html'].map((name) => join(build, name)).find(existsSync);
  check(index, 'Missing index.html');
  const { elements } = inspectDocument(readFileSync(index, 'utf8'));
  const primary = brand.primary.toLowerCase();
  let themes = 0;
  for (const { name, attrs, inHead } of elements) {
    if (!inHead) continue;
    const value = (key) => (attrs.get(key) ?? '').trim().toLowerCase();
    if (name === 'meta' && value('name') === 'theme-color') {
      themes++;
      check(value('content') === primary, 'theme-color must match primary');
    }
    if (name === 'link' && value('rel').split(/\s+/).includes('mask-icon')) {
      check(value('color') === primary, 'mask-icon color must match primary');
    }
  }
  check(themes, 'Missing theme-color in head');
  if (brand.source_primary)
    check(delta(primary, brand.source_primary) <= 5, 'Source primary exceeds ΔE00 5');
  let measurement = '';
  if (hasLogo || extraction) {
    const colors = dominantColors(readPng(join(build, '_source_logo.png')));
    const distance = Math.min(...colors.map((color) => delta(primary, color)));
    check(distance <= 30, 'No dominant logo cluster within ΔE00 30');
    measurement = ' logo ΔE00=' + distance.toFixed(2);
  }
  console.log('[validate-brand-colors] primary=' + primary + measurement);
} catch (error) {
  console.error('[validate-brand-colors] ' + error.message);
  process.exitCode = 1;
}
