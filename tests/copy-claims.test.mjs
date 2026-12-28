import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import test from 'node:test';

const cli = join(import.meta.dirname, '../15-site-generation/validate-banned-slop.mjs');

function build(t) {
  const root = mkdtempSync(join(tmpdir(), 'copy-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = join(root, 'dist');
  mkdirSync(dist);
  return {
    dist,
    page(path, html) {
      const file = join(dist, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, html);
    },
    run(expected) {
      const child = spawnSync(process.execPath, [cli, root], { encoding: 'utf8', timeout: 10000 });
      assert.equal(child.status, expected, child.stderr + child.stdout);
      return child.stderr + child.stdout;
    },
  };
}

test('marketing surfaces keep copy gates without inline percentage or price requirements', t => {
  const { page, run } = build(t);
  for (const file of ['index.html', 'pricing.html', 'features/index.html', 'services/repair.html', 'products/simple.html', 'c/a.html', 'es/pricing.html']) {
    page(file, '<p>Save 25% on $10. <a href="/sources">Sources</a></p>');
  }
  run(0);
  page('pricing.html', 'A game-changing platform');
  assert.match(run(1), /pricing.html.*game-changing/);
});

test('long-form routes include static aliases and localized content', t => {
  const { page, run } = build(t);
  const files = ['blog/a.html', 'research/one/index.html', 'about.html', 'financials/index.html',
    'annual-report.html', 'press/news.html', 'sources.html', 'pt-BR/blog/a.html'];
  for (const file of files) page(file, '<p>More than 2,400 customers</p>');
  const errors = run(1);
  for (const file of files) assert.ok(errors.includes(file + ':'), file);
  assert.match(errors, /2,400 customers/);
});

test('a citation in a second paragraph never covers another claim', t => {
  const { page, run } = build(t);
  page('blog/a.html', '<p>54% growth</p><p>Other data (Smith, 2023)</p>');
  assert.match(run(1), /54%/);
  for (const fake of ['cite', '[1]', '†', '<sup>2</sup>', '<a href="#ref-7">7</a>']) {
    page('blog/a.html', '<p>54% growth ' + fake + '</p>');
    assert.match(run(1), /54%/);
  }
});

test('local reference markers and author dates support inline claims within 200 characters', t => {
  const { page, run } = build(t);
  const sources = '<ol class="references"><li id="ref-7">Smith, J. (2024). Report.</li></ol>';
  for (const cite of ['(Smith &amp; Lee, 2024a, pp. 2–4)', 'Smith (2024)', '(Müller et al., 2022)', '<sup><a href="#ref-7">7</a></sup>']) {
    page('blog/post.html', '<p>Since 2020, 2x faster ' + cite + '</p>' + sources);
    run(0);
  }
  page('blog/post.html', '<p>Since 2020 ' + 'a'.repeat(205) + ' (Smith, 2024)</p>');
  assert.match(run(1), /Since 2020/);
});

test('ignore hidden content, technical examples and references while scanning live text', t => {
  const { page, run } = build(t);
  page('about.html', '<!-- synergy --><template>99%</template><pre>robust</pre><div hidden>leverAge</div>' +
    '<p>Our provenances include somewheres.</p><h2>Sources</h2><p>Smith, J. (2022). Innovative tools.</p>');
  run(0);
  page('about.html', '<p>Most&nbsp;<em>users</em> prefer this.</p>');
  assert.match(run(1), /most users/);
  page('about.html', '<p>Use our inno<span>vative</span> product.</p>');
  assert.match(run(1), /innovative/);
});

test('directory links and empty output cannot count as an inspected page', t => {
  const { dist, page, run } = build(t);
  assert.match(run(1), /no HTML/i);
  page('index.html', '<p>Welcome</p>');
  symlinkSync(dist, join(dist, 'loop'));
  assert.match(run(0), /1 page/);
});

test('literal UI verbs require context review but never count twice', t => {
  const { page, run } = build(t);
  page('features.html', 'Unlock the keypad. Transform the selected layer.');
  const output = run(0);
  assert.match(output, /2 warnings/);
  assert.doesNotMatch(output, /banned marketing/);
});

test('numeric checks preserve amounts and recognize typography', t => {
  const { page, run } = build(t);
  page('research/data.html', 'Revenue of $2.5M, up 30.5&nbsp;%. Retained 40+ users, 2× more than last year.');
  const output = run(1);
  for (const claim of ['$2.5M', '30.5 %', '40+ users', '2× more']) assert.ok(output.includes(claim), claim);
});
