import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const path = name => new URL('../' + name, import.meta.url);
const dirs = ['10-experience-and-design-system', '11-motion-and-interaction-system',
  '12-media-orchestration', '16-cinematic-website-prime-directive', '22-visual-experience'];
const [design, motion, media, site, visual] = dirs.map(dir => readFileSync(path(dir + '/SKILL.md'), 'utf8'));

test('visual checklist keeps all 118 identifiers and checks real content and routes', () => {
  const checks = [...site.matchAll(/^(\d+)\. (.+)$/gm)];
  assert.deepEqual(checks.map(m => +m[1]), Array.from({length: 118}, (_, i) => i + 1));
  const item = n => checks[n-1][2];
  assert.match(item(25), /private/);
  assert.match(item(30), /owned/);
  assert.match(item(48), /visible/);
  assert.match(item(56), /Siteverify/);
  assert.match(item(74), /2\.4\.7/);
  assert.match(item(75), /2\.4\.11/);
  assert.doesNotMatch(site, /5\+ JSON-LD|highest AI citation|Rich Results Test API|OIDC DSN|200ms is fail/);
  const validator = '15-site-generation/validate-page-set-completeness.mjs';
  assert.ok(item(109).includes(validator) && existsSync(path(validator)));
});

test('reduced motion, navigation and missed frames have safe fallbacks', async () => {
  const code = visual.match(/```js\n(export function shouldAnimate[\s\S]*?)\n```/);
  assert.ok(code);
  const { shouldAnimate } = await import('data:text/javascript,' + encodeURIComponent(code[1]));
  for (let bits = 0; bits < 16; bits++) {
    const signals = { visible: !!(bits & 1), onScreen: !!(bits & 2), reduced: !!(bits & 4), paused: !!(bits & 8) };
    assert.equal(shouldAnimate(signals), bits === 3);
  }
  assert.doesNotMatch(visual, /custom cursor/);
  for (const text of [site, visual, motion]) assert.match(text, /pause/i);
  assert.match(motion, /flashes/);
  assert.match(motion, /updateCallbackDone/);
});

test('brand examples contrast dark text on cyan and retain forced color cues', () => {
  const [, foreground, background] = design.match(/CTA foreground `(#[0-9a-f]{6})` on `(#[0-9a-f]{6})`/i) ?? [];
  function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255)
      .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return channels.reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  }
  assert.ok(foreground && background);
  assert.ok((luminance(background) + .05) / (luminance(foreground) + .05) >= 4.5);
  assert.match(design, /@media \(forced-colors: active\)[^}]*}[^}]*aria-current/);
});

test('media routing covers every submodule and prioritizes the first viewport', () => {
  const [header, body] = media.split('\n---\n');
  const modules = [...header.matchAll(/^  - ([\w-]+\.md)$/gm)];
  assert.ok(modules.length);
  for (const [, file] of modules) {
    assert.ok(body.includes('](' + file + ')') && existsSync(path(dirs[2] + '/' + file)), file);
  }
  assert.match(body, /sizes/);
  assert.match(body, /offscreen/);
  assert.doesNotMatch(body, /94% browser support|on all others|R2 forever/);
  assert.doesNotMatch(site, /MUST use AI-generated/);
});
