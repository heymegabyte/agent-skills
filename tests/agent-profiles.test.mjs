import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

// Keep Python dependencies available when isolating Claude settings in a temporary home.
const userBase = execFileSync('python3', ['-c', 'import site; print(site.getuserbase())'], {
  encoding: 'utf8',
}).trim();
const header = '---\nname: probe\ndescription: Useful probe\nmodel: sonnet\ncontext: fork\n';
const profile = (fields = 'tools: Read\nmaxTurns: 4') => header + fields + '\n---\n# Probe\n';

function fixture(t, files, config) {
  const dir = mkdtempSync(join(tmpdir(), 'agent profiles '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'bin/lib'), { recursive: true });
  mkdirSync(join(dir, 'agents'));
  for (const path of ['validate-agents.mjs', 'lib/agent_metadata.py', 'lib/skill_metadata.py']) {
    copyFileSync(join(import.meta.dirname, '../bin', path), join(dir, 'bin', path));
  }
  for (const [file, body] of Object.entries(files)) writeFileSync(join(dir, 'agents', file), body);
  if (config !== undefined) writeFileSync(join(dir, '.claude.json'), config);
  return {
    dir,
    run(status = 0) {
      const result = spawnSync(process.execPath, [join(dir, 'bin/validate-agents.mjs'), '--json'], {
        cwd: dir,
        env: { PATH: process.env.PATH, HOME: dir, PYTHONUSERBASE: userBase },
        encoding: 'utf8',
        timeout: 15000,
      });
      assert.equal(result.status, status, result.stderr || result.stdout);
      const report = JSON.parse(result.stdout);
      assert.equal(report.total, report.errors + report.warnings);
      assert.equal(report.violations.length, report.total);
      return report;
    },
  };
}

test('clean home accepts block tools, folded descriptions, CRLF and sibling aliases', (t) => {
  const body = profile('tools:\n  - Read\n  - Write\nmaxTurns: 1').replace(
    'Useful probe',
    '>\n  Useful\n  probe',
  );
  const f = fixture(t, {
    'probe.md': '\uFEFF' + body.replaceAll('\n', '\r\n'),
    'BACKGROUND-OUTPUT.md': '',
  });
  symlinkSync('probe.md', join(f.dir, 'agents/alias.md'));
  assert.equal(f.run().errors, 0);
});

test('rejects invalid turns, empty tools and malformed YAML while continuing the scan', (t) => {
  const files = Object.fromEntries(
    ['1.5', '12x', '0', '-2', '9007199254740993', 'true', 'null'].map((n) => [
      n + '.md',
      profile('tools: Read\nmaxTurns: ' + n),
    ]),
  );
  files['empty.md'] = profile('tools: []\nmaxTurns: 3');
  files['duplicate.md'] = profile('tools: Read\ntools: Write\nmaxTurns: 1');
  files['delimiter.md'] = profile().replace('---\n#', '---junk\n#');
  const report = fixture(t, files, '{}').run(1);
  assert.equal(report.errors, Object.keys(files).length);
  assert.equal(report.violations.filter((v) => v.field === 'maxTurns').length, 7);
});

test('empty directories and external profile links cannot silently pass', (t) => {
  const f = fixture(t, {}, '{}');
  assert.equal(f.run(1).errors, 1);
  writeFileSync(join(f.dir, 'outside.md'), profile());
  symlinkSync('../outside.md', join(f.dir, 'agents/link.md'));
  assert.equal(f.run(1).errors, 1);
});

test('exact, ambiguous and inline MCP references remain distinct', (t) => {
  const body = profile(
    'tools: [mcp__foo__read, mcp__fo__list, mcp__inline__run]\nmcpServers:\n  - inline:\n      command: local\nmaxTurns: 2',
  );
  const report = fixture(t, { 'probe.md': body }, '{"mcpServers":{"foo":{},"foobar":{}}}').run();
  assert.equal(report.warnings, 1);
  assert.match(report.violations[0].message, /mcp__fo__/);
});

test('malformed settings produce one advisory without leaking their contents', (t) => {
  const report = fixture(t, { 'probe.md': profile() }, 'unprintable marker').run();
  assert.equal(report.warnings, 1);
  assert.doesNotMatch(JSON.stringify(report), /unprintable marker/);
});

test('fallback model spelling and context suffix retain local effort advice', (t) => {
  const body = profile(
    'tools: Read\nmaxTurns: 1\nmodel_fallback: claude-sonnet-4-6[1m]\neffort_fallback: low',
  );
  const report = fixture(t, { 'probe.md': body }, '{}').run();
  assert.equal(report.warnings, 1);
  assert.equal(report.violations[0].field, 'fallback_effort');
});

test('malformed required field types do not pass as truthy values', (t) => {
  const body = profile()
    .replace('name: probe', 'name: [probe]')
    .replace('description: Useful probe', 'description: {}')
    .replace('model: sonnet', 'model: true')
    .replace('tools: Read', 'tools: [Read, 7]');
  const report = fixture(t, { 'probe.md': body }, '{}').run(1);
  assert.deepEqual(
    report.violations.map((v) => v.field),
    ['name', 'description', 'model', 'tools'],
  );
});

test('large JSON diagnostics finish writing to the parent pipe', (t) => {
  const files = Object.fromEntries(
    Array.from({ length: 160 }, (_, n) => [n + '.md', profile('tools: []\nmaxTurns: 0')]),
  );
  assert.equal(fixture(t, files, '{}').run(1).errors, 320);
});

test('resource broker declares its local limits and checks current eligibility', (t) => {
  const body = readFileSync(join(import.meta.dirname, '../agents/resource-broker.md'), 'utf8');
  assert.equal(fixture(t, { 'resource-broker.md': body }).run().total, 0);
  assert.match(body, /verify current eligibility/i);
  assert.doesNotMatch(body, /2026-11-04/);
});
