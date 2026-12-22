import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL('../control-plane/' + name + '.md', import.meta.url), 'utf8');
const matrix = read('capability-matrix');
const checkpoint = read('MIGRATION-PROGRESS');

test('historical deployment evidence does not authorize a new run', () => {
  for (const id of ['2026-09-30', 'ef02fed', '83b92b9', '38c6ed8', 'ec868834']) assert.ok(checkpoint.includes(id));
  assert.doesNotMatch(checkpoint, /now the .*ACTIVE deployment|Cron fires in-session|Clipboard is the ONLY/i);
  assert.doesNotMatch(matrix, /\|\s*verified\s*\||need Cloud-Environment Cloudflare credentials/i);
  assert.match(matrix, /production remains unverified/i);
});

test('the matrix release example rejects a stale but healthy deployment', () => {
  const command = matrix.match(/^node (control-plane\/ccctl\.mjs verify .+)$/m)?.[1];
  assert.ok(command);
  const fixture = `
    globalThis.fetch = async (url) => {
      if (String(url) === 'https://app.example.org/') {
        return new Response('<html>Example</html>', {headers:{'content-type':'text/html'}})
      }
      if (String(url) === 'https://app.example.org/api/health') {
        return Response.json({ok:true,revision:process.env.RELEASE})
      }
      throw Error('unexpected URL')
    }
  `;
  for (const [revision, expected] of [['abc1234', 0], ['old', 1]]) {
    const child = spawnSync(process.execPath, [
      '--import', 'data:text/javascript,' + encodeURIComponent(fixture), ...command.split(' '),
    ], { cwd: new URL('../', import.meta.url), encoding: 'utf8', env: { RELEASE: revision }, timeout: 5000 });
    assert.equal(child.status, expected, child.stderr + child.stdout);
    assert.equal(JSON.parse(child.stdout).ok, expected === 0);
  }
});
