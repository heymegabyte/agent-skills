import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const guide = readFileSync(new URL('../rules/ttfr-north-star.md', import.meta.url), 'utf8');

test('documented paint checks cover all widths and preserve audit errors', () => {
  const snippet = guide.match(/```bash\n([\s\S]*?)\n```/)?.[1];
  assert.ok(snippet);
  const recorder = `node() {
    printf '%s\\n' "$*"
    case "$*" in
      *--breakpoint=390*) return "$EARLY" ;;
      *--breakpoint=1280*) return "$LATE" ;;
    esac
  }`;
  for (const [early, late, expected] of [[0, 0, 0], [0, 1, 1], [2, 1, 2], [1, 2, 2]]) {
    const result = spawnSync('/bin/bash', ['-e', '-c', recorder + '\n' + snippet], {
      env: { PATH: '/nonexistent', PROD_URL: 'https://example.invalid/', EARLY: String(early), LATE: String(late) },
      encoding: 'utf8',
    });
    assert.equal(result.status, expected, result.stderr);
    assert.deepEqual(result.stdout.trim().split('\n'), [375, 390, 768, 1024, 1280, 1920].map(width =>
      'bin/validate-ttfr.mjs --ci --url=https://example.invalid/ --breakpoint=' + width));
  }
});

test('navigation assertions keep field interaction evidence separate', () => {
  const config = JSON.parse(guide.match(/```json\n([\s\S]*?)\n```/)[1]);
  const checks = config.ci.assert.assertions;
  assert.equal(checks['categories:performance'][1].minScore, 0.9);
  assert.equal(checks['first-contentful-paint'][1].maxNumericValue, 1200);
  assert.equal(checks['largest-contentful-paint'][1].maxNumericValue, 2000);
  assert.equal(checks['cumulative-layout-shift'][1].maxNumericValue, 0.05);
  assert.equal(checks['interaction-to-next-paint'], undefined);
  assert.doesNotMatch(guide, /page\.metrics\(/);
});
