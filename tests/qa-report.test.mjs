import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const template = JSON.parse(readFileSync(new URL('../templates/qa-report.json', import.meta.url)));
const checker = fileURLToPath(new URL('../bin/check-qa-report.mjs', import.meta.url));
const dimensions = [[375, 667], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1920, 1080]];

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qa report '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const site = { url: 'https://example.invalid/', release: 'example-build' };
  const now = '2026-01-02T00:00:00Z';
  const reviewers = ['first', 'independent'];
  const scope = { ...site, started_at: '2026-01-01T00:00:00Z', pages: [{ path: '/', state: 'default', reviewers }] };
  const report = { ...structuredClone(template), ...site, generated_at: now, browser: 'Test 1', theme: 'dark' };
  const [page] = report.pages;
  function put(path, value) {
    const bytes = Buffer.isBuffer(value) ? value : JSON.stringify(value);
    writeFileSync(join(dir, path), bytes);
    return { path, sha256: createHash('sha256').update(bytes).digest('hex') };
  }
  function image(width, height, path) {
    const png = new PNG({ width, height });
    png.data.fill(255);
    png.data.fill(0, 0, 3);
    return put(path, PNG.sync.write(png));
  }
  const lighthouse = { gatherMode: 'navigation', lighthouseVersion: 'test', requestedUrl: site.url, finalDisplayedUrl: site.url,
    fetchTime: now, categories: { performance: { score: 0.9 }, accessibility: { score: 0.95 },
      'best-practices': { score: 0.95 }, seo: { score: 0.95 } } };
  page.lighthouse = put('lhr.json', lighthouse);
  const axe = { url: site.url, timestamp: now, testEngine: { name: 'axe-core', version: 'test' },
    passes: [{ id: 'document-title' }], violations: [], incomplete: [] };
  for (const [index, [width, height]] of dimensions.entries()) {
    const row = page.results[index];
    assert.equal(row.breakpoint, width);
    row.viewport = image(width, height, row.viewport.path);
    row.full_page = image(width, height + 10, row.full_page.path);
    row.axe = put(row.axe.path, axe);
    row.interaction_passed = row.manual_accessibility_passed = true;
    row.reviews = reviewers.map(reviewer => ({ reviewer, notes: 'Fixture observation', score: 9,
      viewport_sha256: row.viewport.sha256, full_page_sha256: row.full_page.sha256 }));
  }
  function run(code, change = () => {}) {
    const draft = structuredClone(report);
    const target = structuredClone(scope);
    change(draft.pages[0].results[0], draft, target);
    put('report.json', draft);
    put('scope.json', target);
    const proc = spawnSync(process.execPath, [checker, 'report.json', 'scope.json'], { cwd: dir, encoding: 'utf8' });
    assert.equal(proc.status, code, proc.stdout + proc.stderr);
    const data = JSON.parse(proc.stdout);
    assert.equal(data.status, ['pass', 'fail', 'invalid'][code]);
    return data;
  }
  return { run, axe, lighthouse, put, image, dir };
}

test('six measured widths, independent reviews and inclusive floors', t => {
  const { run, put, axe, lighthouse } = setup(t);
  assert.equal(run(0).screenshots, 12);
  const failed = run(1, (row, report) => {
    row.reviews[1].score = 8.99;
    row.interaction_passed = false;
    row.axe = put('problem.json', { ...axe, violations: [{ id: 'contrast' }] });
    row.issues.push({ id: 'one', severity: 'major', category: 'contrast', description: 'Low contrast',
      element: 'h1', expected: '4.5', actual: '1.8', fix_suggestion: 'Darken text' });
    lighthouse.categories.performance.score = 0.8999;
    report.pages[0].lighthouse = put('slow.json', lighthouse);
  });
  assert.equal(failed.issues, 1);
  assert.equal(failed.failures.length, 5);
  run(1, row => { row.axe = put('incomplete.json', { ...axe, incomplete: [{ id: 'contrast' }] }); });
  run(1, row => { row.manual_accessibility_passed = false; });
});

test('draft, missing states, contradictory findings and stale or reused captures fail closed', t => {
  const { run, put, image, dir, axe, lighthouse } = setup(t);
  run(2, (_, report) => Object.assign(report, template));
  run(2, (_, report) => { report.sign_off = { ready_for_launch: true }; });
  run(2, (_, report) => { report.release = 'earlier'; });
  run(2, (_, report) => { report.pages[0].results.pop(); });
  run(2, (_, report) => { report.pages[0].results[1].breakpoint = 375; });
  run(2, (_, report, scope) => { scope.pages.push({ ...scope.pages[0], state: 'loading' }); });
  run(2, row => { row.reviews[1].reviewer = 'first'; });
  run(2, row => { row.reviews[1].viewport_sha256 = '0'.repeat(64); });
  run(2, row => { row.viewport.sha256 = '0'.repeat(64); });
  run(2, row => { row.full_page = row.viewport; });
  run(2, row => { row.viewport = image(376, 667, 'wrong-size.png'); });
  run(2, row => {
    const blank = new PNG({ width: 375, height: 667 });
    blank.data.fill(255);
    row.viewport = put('blank.png', PNG.sync.write(blank));
    for (const review of row.reviews) review.viewport_sha256 = row.viewport.sha256;
  });
  run(2, row => { row.viewport = put('not.png', Buffer.from('invalid')); });
  run(2, row => { row.axe = put('empty-pass.json', { ...axe, passes: [null] }); });
  run(2, (_, report) => {
    report.pages[0].lighthouse = put('snapshot.json', { ...lighthouse, gatherMode: 'snapshot' });
  });
  run(2, row => { row.axe = put('old.json', { ...axe, timestamp: '2024-01-01T00:00:00Z' }); });
  run(2, (_, report) => {
    report.pages[0].lighthouse = put('redirect.json', { ...lighthouse, finalDisplayedUrl: 'https://example.invalid/login' });
  });
  symlinkSync(checker, join(dir, 'outside'));
  assert.match(run(2, row => { row.axe.path = 'outside'; }).error, /Outside report directory/);
  const duplicate = put('duplicate.json', Buffer.from('{"violations":[{}],"violations":[]}'));
  assert.match(run(2, row => { row.axe = duplicate; }).error, /Duplicate JSON field/);
});
