import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const cli = join(import.meta.dirname, '../15-site-generation/validate-citations.mjs');
const smith = 'Smith, J. (2024). Report.';
const lee = 'Lee, M. (2024). Review.';
const list = text => '<ol class="apa references"><li>' + text + '</li></ol>';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'citation-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = join(root, 'dist');
  mkdirSync(dist);
  return {
    root, dist,
    put(html, name = 'index.html') { writeFileSync(join(dist, name), html); },
    run(status, dir = root) {
      const result = spawnSync(process.execPath, [cli, dir], { encoding: 'utf8', timeout: 10000 });
      assert.equal(result.status, status, result.stderr + result.stdout);
      return result.stderr + result.stdout;
    },
  };
}

test('empty builds and symlink-only inputs cannot prove citation coverage', t => {
  const { root, dist, run, put } = fixture(t);
  assert.match(run(1), /no HTML/i);
  writeFileSync(join(root, 'outside.html'), 'Unrelated');
  symlinkSync(join(root, 'outside.html'), join(dist, 'link.html'));
  assert.match(run(1), /no HTML/i);
  put('A page without citations');
  assert.match(run(0, dist), /1 pages?/);
});

test('one page cannot satisfy the citations on another', t => {
  const { put, run } = fixture(t);
  put('<p>(Smith, 2024)</p>');
  put(list('Smith. (2024). Report.'), 'other.html');
  assert.match(run(1), /index.html/);
});

test('references stay inside real sections and respect heading boundaries', t => {
  const { put, run } = fixture(t);
  const cite = '<p>(Smith, 2024)</p>';
  for (const fake of [
    '<section id="references"></section><p>Smith. (2024). Report.</p>',
    '<div class="preferences">Smith. (2024). Report.</div>',
    '<h2>Sources</h2><h2>Notes</h2>Smith. (2024). Report.',
    '<template>' + list(smith) + '</template>',
  ]) {
    put(cite + fake);
    assert.match(run(1), /Smith/);
  }
  put(cite + '<h2><b>References</b></h2><p>' + smith + '</p>');
  assert.doesNotMatch(run(0), /orphan/);
});

test('common APA combinations survive markup, entities, Unicode and full dates', t => {
  const { put, run } = fixture(t);
  put('<p>(García &amp; <em>Lee</em>, 2024a, pp. 7–9; Smith et al., 2020)</p>' +
    '<p>According to World Health Organization (2021), results vary. Patel (2022) agrees.</p>' +
    '<section id="references"><ul>' +
    '<li>García, A. B., &amp; Lee, M. (2024a, May 2). Report.</li>' +
    '<li>Smith, J., Wu, L., &amp; Li, K. (2020). Results.</li>' +
    '<li>World Health Organization. (2021). Methods.</li>' +
    '<li>Patel, R. (2022). Findings.</li></ul></section>');
  const result = run(0);
  assert.match(result, /4 unique inline/);
  assert.doesNotMatch(result, /orphan/);
});

test('same surnames, organizations and different dates cannot mask a mismatch', t => {
  const { put, run } = fixture(t);
  for (const [cite, ref] of [
    ['(Smith &amp; Lee, 2024)', 'Smith, J., &amp; Wu, M. (2024). Other.'],
    ['(Smith et al., 2024)', smith],
    ['(Smith, 2024b)', 'Smith, J. (2024a). Earlier.'],
    ['(City Health Organization, 2024)', 'World Health Organization. (2024). Study.'],
    ['Smith (2024)', lee],
    ['(Wu, 2025; Smith, 2024)', smith],
  ]) {
    put('<p>' + cite + '</p>' + list(ref));
    assert.match(run(1), /no matching/);
  }
});

test('only readable body text can cite an entry and unrelated links never count', t => {
  const { put, run } = fixture(t);
  const citation = '(Smith, 2024)';
  put('<title>' + citation + '</title><!--' + citation + '-->' +
    ['script', 'style', 'template', 'code', 'pre', 'noscript'].map(tag => '<' + tag + '>' + citation + '</' + tag + '>').join('') +
    '<p hidden>' + citation + '</p>' + list(smith + ' ' + citation) +
    '<footer><a href="https://example.org/">Other</a></footer>');
  const out = run(0);
  assert.match(out, /orphan reference/);
  assert.match(out, /DOI or URL/);
  put('<p>' + citation + '</p>' + list(smith + ' https://doi.org/10.1234/example'));
  assert.doesNotMatch(run(0), /warnings/);
});

test('source links resolve uniquely to the correct rendered entry', t => {
  const { put, run } = fixture(t);
  const cite = '<p><a href="#ref-1">(Smith, 2024)</a></p>';
  const entry = '<li id="ref-1">' + smith + '</li>';
  put(cite + '<ol id="references">' + entry + '</ol>');
  run(0);
  put(cite + list(smith));
  assert.match(run(1), /ref-1/);
  put(cite + '<ol id="references">' + entry + '</ol><p id="ref-1">Other</p>');
  assert.match(run(1), /ref-1/);
  put(cite + '<ol id="references"><li id="ref-1">' + lee + '</li><li>' + smith + '</li></ol>');
  assert.match(run(1), /ref-1/);
});

test('numeric markers check supplied bibliography keys and source fingerprints', t => {
  const { root, put, run } = fixture(t);
  put('<p>Value<sup><a href="#ref-1">1</a></sup></p><ol class="references"><li id="ref-1">' + smith + '</li></ol>');
  const manifest = value => writeFileSync(join(root, '_citations.json'), JSON.stringify(value));
  manifest({ 'ref-1': { authors: ['Smith, J.'], year: 2024 } });
  assert.doesNotMatch(run(0), /orphan/);
  manifest({});
  assert.match(run(1), /ref-1/);
  manifest({ 'ref-1': { authors: ['Lee, M.'], year: 2024 } });
  assert.match(run(1), /ref-1/);
  writeFileSync(join(root, '_citations.json'), '{');
  assert.match(run(1), /_citations.json/);
});

test('same-year collisions require a distinguishing date suffix', t => {
  const { put, run } = fixture(t);
  put('<p>(Smith, 2024)</p><references><p>' + smith + '</p><p>Smith, J. (2024). Second.</p></references>');
  assert.match(run(1), /ambiguous reference/);
  put('<p>(Smith, 2024a; Smith, 2024b)</p><references><p>Smith, J. (2024a). First.</p><p>Smith, J. (2024b). Second.</p></references>');
  assert.doesNotMatch(run(0), /orphan/);
});

test('organization names and narrative pairs resolve without surname truncation', t => {
  const { put, run } = fixture(t);
  put('<p>Smith and Lee (2020) cite the agency (U.S. Bureau of Labor Statistics, 2024).</p>' +
    '<div id="bibliography"><p>Smith, J., &amp; Lee, M. (2020). Review.</p>' +
    '<p>U.S. Bureau of Labor Statistics. (2024). Dataset.</p></div>');
  assert.match(run(0), /2 unique inline/);
});
