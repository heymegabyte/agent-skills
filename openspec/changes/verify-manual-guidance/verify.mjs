import { strict as assert } from 'node:assert';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const base = new URL('../../../', import.meta.url);
const source = readFileSync(new URL('openspec/changes/reserve-actions-for-manual-parallel-commands/verify.mjs', base), 'utf8');
const temp = mkdtempSync(join(tmpdir(), 'manual-guidance-'));
try {
  const script = join(temp, 'verify.mjs');
  const controls = [
    '--update-snapshots=none', 'preserve the process status',
    'no live fallback', 'Avoid shared shell initialization',
    'python3 bin/eval-skill-router.py', 'score drop greater than 0.5',
    'score.parse(current) < score.parse(baseline) - 0.5;',
  ];
  for (const term of [null, ...controls]) {
    const suffix = term ? '.replaceAll(' + JSON.stringify(term) + ', "")' : '';
    const altered = source.replace('new URL("../../../" + path, import.meta.url)',
      'new URL(path, ' + JSON.stringify(base.href) + ')').replace('const body = read(path);',
      'const body = read(path)' + suffix + ';');
    writeFileSync(script, altered);
    const run = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, term ? 1 : 0, run.stderr);
    if (term) assert.ok(run.stderr.includes(' missing ') && run.stderr.includes(term), run.stderr);
  }
  console.log('Portable guidance passed with ' + controls.length + ' negative controls.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
