import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = new URL('../', import.meta.url);
const guide = new URL('rules/theme-tools-json-render-site-flow.md', source);
const read = file => readFileSync(file, 'utf8');
const { skills } = JSON.parse(read(new URL('config/theme-tools-skill-map.json', source)));

for (const [dir, name, anchor] of [
  ['15-site-generation', 'site-generation', 'choose-the-starter'],
  ['21-app-foundation', 'app-foundation', 'plan-accounts-offline'],
]) {
  test(name + ' links to the shared procedure from each client layout', () => {
    for (const path of [
      dir + '/SKILL.md',
      '.agents/skills/' + dir + '.md',
      '.agents/skills/' + name + '/SKILL.md',
      '.claude/skills/' + name + '/SKILL.md',
    ]) {
      const entry = new URL(path, source);
      const body = read(entry);
      const ui = skills[dir].packages.find(id => id.endsWith('/ui'));
      assert.ok(ui && body.includes(ui), path);
      assert.ok(!body.includes('@theme.tools/ui'), path);
      const links = Array.from(body.matchAll(/\]\(([^)]+)\)/g), ([, target]) => new URL(target, entry).href);
      assert.ok(links.includes(guide.href + '#' + anchor), path);
    }
    assert.ok(read(guide).split('\n').some(line => line.toLowerCase() === '## ' + anchor.replaceAll('-', ' ')));
  });
}

test('Short website prompts retain a path to the starter from the reserved checklist', () => {
  const manifest = new URL('rules/website-build-manifest.md', source);
  const text = read(manifest);
  assert.ok(text.includes(skills['15-site-generation'].packages.find(id => id.endsWith('/ui'))));
  assert.ok(text.includes('](theme-tools-json-render-site-flow.md#choose-the-starter)'));
});

test('Composition is conditional on the installed command and an untouched site document', () => {
  const text = read(guide);
  assert.ok(text.includes('node scripts/compose-site.mjs brief.json home.json gallery.json'));
  assert.ok(text.includes('node scripts/compose-site.mjs site.json'));
  const condition = text.split('\n').find(line => line.includes('`scripts/compose-site.mjs`'));
  assert.match(condition, /ships .*untouched `src\/site\.json` .*`null`/);
});

test('The starter command supplies the complete trust set and keeps the source option separate', () => {
  const starter = 'node scripts/materialize-master-site-template.mjs ../my-site';
  const text = read(guide);
  assert.ok(text.includes('`' + starter + '`'));
  assert.ok(text.includes(starter + ' --bundle "$BUNDLE" --receipt-sha256 "$ATTESTATION_SHA256" --provenance-receipt "$QUALIFICATION_RECEIPT"'));
  assert.ok(text.includes('package-slsa-provenance-attestation.json'));
});

test('Offline planning uses the local executable with separate target and callback examples', () => {
  const text = read(guide);
  const executable = './apps/web/node_modules/.bin/theme-tools accounts ';
  for (const command of ['list', 'plan web', 'plan site https://studio.example github google-drive']) {
    assert.ok(text.includes(executable + command), command);
  }
  for (const callback of ['/api/auth/callback/', '/api/mcp-auth/callback/', '/api/account/callback/']) {
    assert.ok(text.includes(callback), callback);
  }
  assert.doesNotMatch(text, /pnpm\b[^\n]*\bexec theme-tools accounts/);
});
