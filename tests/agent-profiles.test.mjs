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
  for (const path of ['validate-agents.mjs', 'agent-mcp-map.mjs', 'lib/agent_metadata.py', 'lib/skill_metadata.py']) {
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
  writeFileSync(join(f.dir, 'agents/probe.md'), profile('tools: []\nmaxTurns: 1'));
  assert.equal(f.run(1).errors, 2);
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
  assert.equal(f.run(1).violations[0].field, 'frontmatter');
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
  assert.match(body, /^maxTurns: 30$/m);
  assert.match(body, /verify current eligibility/i);
  assert.doesNotMatch(body, /2026-11-04/);
});

function mapAgents(t, fields, config, ...args) {
  const { dir } = fixture(t, { 'probe.md': '\uFEFF' + profile(fields).replaceAll('\n', '\r\n') }, config);
  return spawnSync(process.execPath, [join(dir, 'bin/agent-mcp-map.mjs'), ...args], {
    cwd: dir, env: { PATH: process.env.PATH, HOME: dir, PYTHONUSERBASE: userBase }, encoding: 'utf8', timeout: 15000,
  });
}

test('server inventory reads block lists and separates local definitions from exact registrations', t => {
  const result = mapAgents(t, 'tools:\n  - mcp__git__fetch__notes\n  - mcp__*\nmcpServers:\n  - git\n  - local:\n      command: private-marker',
    '{"mcpServers":{"git":{},"gitlab":{}}}', '--json');
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /private-marker/);
  assert.deepEqual(JSON.parse(result.stdout).map(row => [row.mcpRef, row.status]), [
    ['mcp__git__*', 'MATCH'], ['mcp__*', 'WILDCARD'], ['mcp__local__*', 'INLINE'],
  ]);
});

test('missing references fail in both output modes and malformed input stays private', t => {
  for (const args of [[], ['--json']]) {
    const result = mapAgents(t, 'tools: mcp__missing__*', '{}', ...args);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /MISSING/);
  }
  for (const config of ['{"mcpServers":[]}', '{"private-marker":oops}']) {
    const result = mapAgents(t, 'tools: Read', config, '--json');
    assert.equal(result.status, 1);
    assert.doesNotMatch(result.stderr + result.stdout, /private-marker/);
  }
});

test('client-ineligible names and incomplete MCP selectors fail without user settings', t => {
  for (const name of ['-probe', 'a:b', 'x'.repeat(257)]) {
    const result = fixture(t, { 'bad.md': profile().replace('name: probe', 'name: ' + name) }).run(1);
    assert.ok(result.violations.some(item => item.field === 'name'));
  }
  const valid = profile('tools: mcp__*\nmaxTurns: 2').replace('name: probe', 'name: ' + 'x'.repeat(256));
  assert.equal(fixture(t, { 'valid.md': valid }).run().errors, 0);
  const invalid = profile('tools: mcp__foo__\nmaxTurns: 2');
  assert.equal(fixture(t, { 'bad.md': invalid }).run(1).errors, 1);
  for (const key of ['""', 'service']) {
    assert.equal(mapAgents(t, 'tools: Read\nmcpServers:\n  - ' + key + ': {}', '{}', '--json').status, 1);
  }
});

test('permission mode and denial list diagnostics stay private and scan all profiles', t => {
  const modes = ['bypassPermissions', 'null', 'true', '[plan]', 'private-marker', '" plan "'];
  const lists = ['null', 'false', '[]', 'Read,,Edit', '[Read, 1]', '[Edit, Edit]', '["private-marker: value"]'];
  const files = {};
  for (const [index, mode] of modes.entries())
    files['mode' + index + '.md'] = profile('tools: Read\nmaxTurns: 1\npermissionMode: ' + mode);
  for (const [index, list] of lists.entries())
    files['deny' + index + '.md'] = profile('tools: Read\nmaxTurns: 1\ndisallowedTools: ' + list);
  const report = fixture(t, files).run(1);
  assert.equal(report.errors, modes.length + lists.length);
  assert.equal(report.violations.filter(v => v.field === 'permissionMode').length, modes.length);
  assert.equal(report.violations.filter(v => v.field === 'disallowedTools').length, lists.length);
  assert.doesNotMatch(JSON.stringify(report), /private-marker/);
});

test('protected roles retain deny rules by stem and declared name', t => {
  const files = {
    'architect.md': profile(),
    'review.md': profile('tools: Read\nmaxTurns: 1\ndisallowedTools: Write').replace('name: probe','name: deploy-verifier'),
    'ceo.md': profile('tools: Read\nmaxTurns: 1\ndisallowedTools: mcp__other__*'),
    'visual-qa.md': profile('tools: Read\nmaxTurns: 1\ndisallowedTools: [Edit]'),
    'security-reviewer.md': profile('tools: Read\nmaxTurns: 1\ndisallowedTools: Write, Edit'),
  };
  const report = fixture(t, files).run(1);
  assert.equal(report.errors, Object.keys(files).length);
  assert.ok(report.violations.every(v => v.field === 'disallowedTools'));
});

test('supported native modes, list formats and explicit protected denials pass', t => {
  const files = {
    'architect.md': profile('tools: Read\nmaxTurns: 1\ndisallowedTools: Edit, Write'),
    'security-reviewer.md': profile('tools: Read\nmaxTurns: 1\ndisallowedTools: [Write, Edit, Agent]'),
    'ceo.md': profile('tools: Read\nmaxTurns: 1\ndisallowedTools:\n  - mcp__stripe__*'),
  };
  for (const mode of ['default','manual','acceptEdits','auto','dontAsk','plan'])
    files[mode+'.md'] = profile('tools: Read\nmaxTurns: 1\npermissionMode: '+mode);
  assert.equal(fixture(t, files).run().errors, 0);
});

test('near-miss authority keys cannot be ignored as harmless profile extensions', t => {
  const files = {};
  for (const key of ['permission-mode', 'PermissionMode', 'disallowed_tools', 'disallowedtools'])
    files[key+'.md'] = profile('tools: Read\nmaxTurns: 1\n'+key+': private-marker');
  const report = fixture(t, files).run(1);
  assert.equal(report.errors, Object.keys(files).length);
  assert.doesNotMatch(JSON.stringify(report), /private-marker/);
});

test('similar registrations are diagnostics and never satisfy named tool references', t => {
  for (const [names, expected] of [[['github-hardened-mcp'], 'MISMATCH'], [['github-a', 'github-b'], 'AMBIGUOUS']]) {
    const config = JSON.stringify({mcpServers: Object.fromEntries([...names, 'other'].map(name => [name, {}]))});
    for (const args of [[], ['--json']]) {
      const result = mapAgents(t, 'tools: mcp__github__search, mcp__other__read', config, ...args);
      assert.equal(result.status, 1);
      assert.match(result.stdout, new RegExp(expected));
      assert.match(result.stdout, /MATCH/);
    }
  }
});

test('portable reviewer profiles validate without a user-level Playwright server', t => {
  const browsers = ['visual-qa','accessibility-auditor','performance-profiler','completeness-checker','deploy-verifier'];
  const files = {};
  for (const name of [...browsers, 'incident-responder', 'resource-broker']) {
    files[name+'.md'] = readFileSync(join(import.meta.dirname, '../agents', name+'.md'), 'utf8');
  }
  const registered = '{"mcpServers":{"github-hardened-mcp":{},"sentry":{}}}';
  assert.deepEqual(fixture(t, files, registered).run().violations, []);
  for (const name of browsers) {
    const body = files[name+'.md'];
    assert.match(body, /Playwright/);
    assert.match(body, /INCOMPLETE/);
    assert.match(body, /^disallowedTools: Write, Edit/m);
    assert.doesNotMatch(body, /mcp__playwright__|npx playwright/);
  }
  assert.match(files['incident-responder.md'], /mcp__github-hardened-mcp__search_issues_and_pull_requests/);
  assert.doesNotMatch(files['resource-broker.md'], /mcp__github/);
});
