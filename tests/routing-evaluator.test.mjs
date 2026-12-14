import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const script = 'bin/eval-skill-router.py';
const valid = { id: 'first', prompt: 'match', required_trigger_matches: ['alpha'] };
const suite = (...cases) => ({ version: 1, cases });

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'router eval '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'bin'));
  mkdirSync(join(cwd, 'evals'));
  copyFileSync(new URL('../' + script, import.meta.url), join(cwd, script));
  writeFileSync(join(cwd, 'bin/skill-router.py'), `
from pathlib import Path
import os

def discover_skills():
    return [{"id": "alpha"}, {"id": "rules/beta"}]

def cmd_route(prompt, cwd, offline):
    assert offline and os.environ["AGENT_SKILLS_DISABLE_EMBEDDINGS"] == "1"
    assert "AGENT_SKILLS_TELEMETRY_PATH" not in os.environ
    marker = Path(cwd) / "ran"
    repeated = marker.exists()
    marker.touch()
    rows = [{"id": "alpha", "reason": "trigger-match" if prompt == "match" else "fallback"}]
    if prompt == "empty" or (prompt == "unstable" and repeated):
        rows = []
    if prompt == "duplicate":
        rows *= 2
    return {"selected": rows, "dependency_errors": ["missing"] if prompt == "broken" else []}
`);
  return (data, check = ['-B', script]) => {
    writeFileSync(join(cwd, 'evals/router-routing-cases.json'),
      typeof data === 'string' ? data : JSON.stringify(data));
    const result = spawnSync('python3', check, {
      cwd, encoding: 'utf8', timeout: 15000,
      env: { ...process.env, AGENT_SKILLS_TELEMETRY_PATH: join(cwd, 'telemetry') },
    });
    assert.ifError(result.error);
    assert.equal(result.stderr, '');
    return { status: result.status, ran: existsSync(join(cwd, 'ran')), report: JSON.parse(result.stdout) };
  };
}

test('invalid suites and later bad cases stop before any route runs', t => {
  const run = fixture(t);
  const negative = { id: 'last', prompt: 'other', forbidden_trigger_matches: ['rules/beta'] };
  for (const invalid of [
    suite(), { ...suite(valid), version: true }, { ...suite(valid), version: 2 },
    { ...suite(valid), unexpected: [] }, '{"version":1,"cases":[], "cases":[{"id":"a","prompt":"match","required":["alpha"]}]}', '{',
    suite(valid, valid), suite(null), suite({ id: 'only', prompt: 'match' }),
    suite({ ...valid, prompt: ' ' }), suite({ ...valid, id: '' }), suite({ ...valid, require: [] }),
    suite(valid, { ...negative, forbidden_trigger_matches: ['unknown'] }),
    suite(valid, { ...negative, forbidden_trigger_matches: [] }),
    suite({ ...valid, required: ['alpha', 'alpha'] }), suite({ ...valid, required: [null] }),
    suite({ ...valid, required: 'alpha' }), suite({ ...valid, forbidden_trigger_matches: ['alpha'] }),
  ]) {
    const { status, ran, report } = run(invalid);
    assert.equal(status, 2, JSON.stringify(invalid));
    assert.equal(ran, false);
    assert.equal(report.status, 'fail');
    assert.deepEqual(report.cases, []);
    assert.ok(report.error);
  }
});

test('an importing caller validates against its own catalog without running the CLI', t => {
  const input = suite({ id: 'extra', prompt: 'test', required: ['external'] });
  const { report, status, ran } = fixture(t)(input, ['-B', '-c', `
import json, runpy
load = runpy.run_path("bin/eval-skill-router.py")["load_cases"]
print(json.dumps(load("evals/router-routing-cases.json", {"external"})))
`]);
  assert.equal(status, 0);
  assert.equal(ran, false);
  assert.deepEqual(report, input.cases);
});

test('forbidden triggers allow other reasons and negative-only cases', t => {
  const result = fixture(t)(suite(valid,
    { id: 'negative', prompt: 'other', forbidden_trigger_matches: ['alpha'] },
    { id: 'fallback', prompt: 'other', required: ['alpha'], forbidden_trigger_matches: ['alpha'] }));
  assert.equal(result.status, 0);
  assert.equal(result.report.status, 'pass');
  assert.deepEqual(result.report.cases.map(row => row.id), ['first', 'negative', 'fallback']);
});

test('reports mismatches and changing selections with exit code one', t => {
  const { report, status } = fixture(t)(suite(
    { id: 'unstable', prompt: 'unstable', required: ['alpha'] },
    { id: 'negative', prompt: 'match', forbidden_trigger_matches: ['alpha'] },
    { id: 'missing', prompt: 'other', required: ['rules/beta'], required_trigger_matches: ['alpha'] }));
  assert.equal(status, 1);
  assert.equal(report.status, 'fail');
  assert.equal(report.cases[0].deterministic, false);
  assert.deepEqual(report.cases[1].forbidden, ['alpha']);
  assert.deepEqual(report.cases[2].missing, ['rules/beta']);
  assert.deepEqual(report.cases[2].missing_trigger_matches, ['alpha']);
});

test('duplicate selections and unresolved dependencies cannot certify a pass', t => {
  const run = fixture(t);
  for (const prompt of ['duplicate', 'broken']) {
    const { status, report } = run(suite({ id: prompt, prompt, required: ['alpha'] }));
    assert.equal(status, 2);
    assert.equal(report.status, 'fail');
    assert.ok(report.error.includes(prompt));
  }
});

test('empty output cannot pass a negative-only case', t => {
  const { report, status } = fixture(t)(suite({ id: 'empty', prompt: 'empty', forbidden_trigger_matches: ['alpha'] }));
  assert.equal(status, 2);
  assert.match(report.error, /empty/);
});
