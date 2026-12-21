import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { renderBibliographyWidgetHtml, renderCanonicalLayout } from '../bin/estate-blog-publish.ts';

function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'renderer # '));
  const previous = process.env.ESTATE_REPOS_ROOT;
  process.env.ESTATE_REPOS_ROOT = root;
  t.after(() => {
    if (previous === undefined) delete process.env.ESTATE_REPOS_ROOT;
    else process.env.ESTATE_REPOS_ROOT = previous;
    rmSync(root, { recursive: true, force: true });
  });
  const base = join(root, 'theme.tools/packages/blog');
  mkdirSync(join(base, 'dist'), { recursive: true });
  mkdirSync(join(base, 'src'));
  const marker = join(root, 'unexpected-load');
  const unexpected = 'require("node:fs").writeFileSync(' + JSON.stringify(marker) + ', "loaded")';
  const write = (file, body) => writeFileSync(join(base, file), body);
  return { base, marker, unexpected, write };
}

test('refuse invalid citations before executing optional renderers', (t) => {
  const { write, unexpected, marker } = workspace(t);
  write('dist/site.js', unexpected);
  assert.throws(
    () => renderBibliographyWidgetHtml([{ canonicalUrl: 'file:///invalid' }]),
    /Invalid citation URL/,
  );
  assert.equal(existsSync(marker), false);
});

test('a directory index cannot stand in for the requested renderer file', (t) => {
  const { base, write, unexpected, marker } = workspace(t);
  mkdirSync(join(base, 'dist/site.js'));
  write('dist/site.js/index.js', unexpected);
  assert.throws(() => renderBibliographyWidgetHtml([]), /blog renderer.*dist\/site\.js/);
  assert.equal(existsSync(marker), false);
});

test('an incomplete build reports the requested module and never mixes renderer trees', (t) => {
  const { write, unexpected, marker } = workspace(t);
  write('dist/site.js', 'exports.escapeHtml = String');
  write('src/cms.ts', unexpected);
  assert.throws(
    () =>
      renderCanonicalLayout({ host: 'example.org', title: '', description: '', canonical: '' }, ''),
    (error) => /blog renderer.*dist\/cms\.js/.test(error.message) && error.cause?.code === 'ENOENT',
  );
  assert.equal(existsSync(marker), false);
});

test('preserve a renderer initialization error without retrying the source tree', (t) => {
  const { write, unexpected, marker } = workspace(t);
  write('dist/site.js', 'throw Error("fixture initialization failed")');
  write('src/site.ts', unexpected);
  assert.throws(
    () => renderBibliographyWidgetHtml([]),
    (error) =>
      /blog renderer.*dist\/site\.js/.test(error.message) &&
      error.cause?.message === 'fixture initialization failed',
  );
  assert.equal(existsSync(marker), false);
});

test('load only the required source module when the build is absent', (t) => {
  const { write, unexpected, marker } = workspace(t);
  write('src/site.ts', 'export const escapeHtml = (s: string) => s.replaceAll("<", "&lt;")');
  write('src/cms.ts', unexpected);
  const html = renderBibliographyWidgetHtml([
    {
      canonicalUrl: 'https://example.org/',
      number: 1,
      title: '<Title>',
      publisher: 'Publisher',
      authorityTier: 'peer_reviewed',
      excerptOrParaphrase: 'Excerpt',
      sectionLocator: 'Introduction',
      contentSha256: 'a'.repeat(64),
      retrievedAt: '2026-01-01',
      backlinkIds: [],
    },
  ]);
  assert.match(html, /&lt;Title>/);
  assert.equal(existsSync(marker), false);
});

test('missing escape helper fails explicitly even for an empty bibliography', (t) => {
  const { write } = workspace(t);
  write('dist/site.js', 'exports.escapeHtml = null');
  assert.throws(() => renderBibliographyWidgetHtml([]), /blog renderer.*escapeHtml/);
});
