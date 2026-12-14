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
  for (const term of [null, '--update-snapshots=none', 'preserve the process status',
    'no live fallback', 'Avoid shared shell initialization']) {
    const suffix = term ? '.replaceAll(' + JSON.stringify(term) + ', "")' : '';
    const altered = source.replace('new URL("../../../" + path, import.meta.url)',
      'new URL(path, ' + JSON.stringify(base.href) + ')').replace('const body = read(path);',
      'const body = read(path)' + suffix + ';');
    writeFileSync(script, altered);
    const run = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 10000 });
    assert.equal(run.status, term ? 1 : 0, run.stderr);
    if (term) assert.ok(run.stderr.includes(' missing ') && run.stderr.includes(term), run.stderr);
  }
  console.log('Portable guidance passed with four negative controls.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
