import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog, orcaSession, compareInventory } from '../bin/worker-skill-budget.mjs';

const prompt = lines => [{ role: 'developer', content: [{ text:
  '<skills_instructions>\n### Skill roots\n- `r1` = `/sample`\n### Available skills\n' + lines + '\n</skills_instructions>' }] }];
test('compare provider catalogs by name and resolved location including aliases', () => {
  const before = catalog(prompt('- app:seo: (file: r1/seo/SKILL.md)\n- seo: (file: r1/seo/SKILL.md)'));
  const after = catalog(prompt('- app:seo [r1]\n- seo [r1]'));
  assert.deepEqual(before.entries, after.entries);
  assert.ok(before.bytes > after.bytes);
  assert.equal(after.entries.length, 2);
  assert.notDeepEqual(after.entries, catalog(prompt('- seo [r1]')).entries);
  assert.notDeepEqual(after.entries, catalog(prompt('- app:seo [r1]\n- seo: (file: /another/SKILL.md)')).entries);
});
test('missing, spoofed and unfamiliar formats cannot count as a passing catalog', () => {
  assert.throws(() => catalog([]));
  assert.throws(() => catalog([{...prompt('- test [r1]')[0],role:'user'}]));
  assert.throws(() => catalog(prompt('- test [r9]')));
  assert.throws(() => catalog(prompt('- unknown')));
});

const event = (type, payload) => ({ type, payload });
const log = [
  event('session_meta', { originator: 'orca_desktop', cwd: process.cwd() }),
  event('event_msg', { type: 'task_started', turn_id: 'test' }),
  event('response_item', { role: 'user', content: [{ text: 'Exceeded skills context budget. Private example.' }] }),
  event('response_item', prompt('- a [r1]\n- a: (file: /another/a/SKILL.md)')[0]),
  event('event_msg', { type: 'task_complete', turn_id: 'test' }),
];
const inventory = [
  { name: 'a', path: '/sample/a/SKILL.md', enabled: true },
  { name: 'a', path: '/another/a/SKILL.md', enabled: true },
  { name: 'manual', path: '/sample/manual/SKILL.md', enabled: true },
  { name: 'off', path: '/sample/off/SKILL.md', enabled: false },
];
const compare = (events, rows = inventory) =>
  compareInventory(orcaSession(events), rows, file => file.includes('/manual/'), file => file);

test('native check preserves distinct paths, filters explicit-only policies and emits counts only', () => {
  const result = compare(log);
  assert.equal(result.visible, 2);
  assert.equal(result.eligible, 2);
  assert.equal(result.explicitOnly, 1);
  assert.equal(result.matches, true);
  assert.doesNotMatch(JSON.stringify(result), /sample|another|Private|test|SKILL\.md/);
  assert.equal(compare(log, inventory.slice(1)).matches, false);
  assert.equal(compare(log, [...inventory, { name: 'lost', path: '/x/lost/SKILL.md', enabled: true }]).matches, false);
  assert.equal(compare(log, [inventory[0], inventory[0]]).matches, false);
});

test('native check requires a completed Orca chat in this project with no actual warning', () => {
  for (const message of ['Exceeded skill context budget.', 'Exceeded skills context budget. Some skills were not included.']) {
    const warned = log.toSpliced(3, 0, event('event_msg', { type: 'warning', message }));
    assert.equal(compare(warned).matches, false);
  }
  for (const events of [
    log.slice(0,-1), log.slice(1), log.toSpliced(3,1),
    [event('session_meta', {originator: 'codex_cli_rs', cwd: process.cwd()}), ...log.slice(1)],
    [event('session_meta', {originator: 'orca_desktop', cwd: '/'}), ...log.slice(1)],
    [...log, event('event_msg', {type: 'task_started', turn_id: 'other'})],
    [...log.slice(0,-1), event('event_msg', {type: 'task_complete', turn_id: 'other'})],
  ]) assert.throws(() => compare(events));
});

test('optional descriptions and paths with spaces preserve the correct identity', () => {
  const sample = catalog(prompt('- app:seo [r1]: Discover a blog.\n- app:site: Site (file: /Mac HD/site/SKILL.md)'));
  assert.deepEqual(sample.entries.map(s => JSON.parse(s)), [['app:seo', '/sample/seo/SKILL.md'], ['app:site', '/Mac HD/site/SKILL.md']]);
  const repeated = prompt('- sample [r1]');
  repeated[0].content[0].text = repeated[0].content[0].text.replace('### Available skills', '- `r1` = `/shadow`\n### Available skills');
  assert.throws(() => catalog(repeated));
});

test('native check rejects repeated metadata, mixed runs and failed inventories', () => {
  assert.throws(() => compare([...log, log[0]]));
  assert.throws(() => compare([...log, ...log]));
  assert.throws(() => compare(log.toSpliced(3, 0, event('event_msg', {type:'turn_aborted'}))));
  assert.throws(() => compare(log, [{name: 'x', path: '/x'}]));
  assert.throws(() => compare(log, [{name: 'x', path: 'x', enabled: true}]));
});

test('same-size substitution fails without looking up untrusted transcript paths', () => {
  const session = orcaSession(log);
  const paths = [];
  session.entries[0] = JSON.stringify(['a', '/net/unknown/SKILL.md']);
  const result = compareInventory(session, inventory, file => file.includes('/manual/'), file => {
    paths.push(file);
    return file;
  });
  assert.equal(result.eligible, result.visible);
  assert.equal(result.matches, false);
  assert.equal(paths.includes('/net/unknown/SKILL.md'), false);
});

test('wait for loaded, stable plugins and refuse premature, missing or erroneous reports', async () => {
  const { collectInventory } = await import('../bin/worker-skill-budget.mjs');
  const reply = (id, skills, errors = []) => ({ id, result: { data: [{ cwd: process.cwd(), skills, errors }] } });
  const changed = { method: 'skills/changed' };
  const start = [{ id: 1 }, reply(2, inventory.slice(0,1)), changed, { method: 'account/updated' }];
  const loaded = [...start, changed, {id: 3}];
  const requests = [];
  const replay = messages => collectInventory(messages.map(x => JSON.stringify(x)),
    (id, method) => requests.push([id, method]), async () => {});
  const actual = await replay([...loaded, reply(4, inventory.slice(0,1)), changed,
    reply(5, inventory), reply(6, [...inventory].reverse())]);
  assert.deepEqual(actual, [...inventory].reverse());
  assert.equal(requests.filter(([,method]) => method === 'skills/extraRoots/set').length, 1);
  assert.equal(requests.at(-1)[0], 6);
  await assert.rejects(replay(start));
  await assert.rejects(replay([...loaded, reply(4, inventory)]));
  await assert.rejects(replay([...loaded, reply(4, inventory, [{}])]));
  await assert.rejects(replay([...loaded, reply(4, inventory), reply(5, inventory.slice(0,1))]));
});

test('account and skill notifications can arrive in either order, both must arrive', async () => {
  const { collectInventory } = await import('../bin/worker-skill-budget.mjs');
  const snapshot = { data: [{cwd:process.cwd(), skills: inventory, errors:[]}] };
  const account = {method:'account/updated'};
  const plugins = {method:'skills/changed'};
  const replay = changes => collectInventory([
    {id:1}, {id:2}, ...changes, {id:3}, {id:4,result:snapshot}, {id:5,result:snapshot}
  ].map(m => JSON.stringify(m)), () => {}, async () => {});
  await assert.rejects(replay([account]));
  await assert.rejects(replay([plugins]));
  assert.deepEqual(await replay([plugins, account]), inventory);
  assert.deepEqual(await replay([account, plugins]), inventory);
});

test('latest mode constrains the index query and refuses catalog drift during lookup', async () => {
  const { collectInventory } = await import('../bin/worker-skill-budget.mjs');
  const listing = { data: [{ cwd: process.cwd(), skills: inventory, errors: [] }] };
  const base = [
    { id: 1 }, { method: 'account/updated' }, { method: 'skills/changed' },
    { id: 3 }, { id: 4, result: listing }, { id: 5, result: listing },
  ];
  const calls = [];
  const replay = tail => collectInventory([...base, ...tail].map(row => JSON.stringify(row)),
    (id, method, params) => calls.push({ id, method, params }), async () => {}, true);
  const result = await replay([{ id: 10, result: { data: [] } }]);
  assert.deepEqual(result, { skills: inventory, threads: [] });
  assert.deepEqual(calls.at(-1), {
    id: 10, method: 'thread/list', params: {
      cwd: process.cwd(), currentAccountOnly: true, useStateDbOnly: true,
      sourceKinds: ['vscode'], modelProviders: ['openai'], archived: false,
      sortKey: 'created_at', sortDirection: 'desc', limit: 16,
    },
  });
  await assert.rejects(replay([{ method: 'skills/changed' }, { id: 10, result: { data: [] } }]));
  await assert.rejects(replay([{ id: 10, error: { message: 'private' } }]));
});

test('latest mode reads only a unique, recent native chat with the indexed identity', async t => {
  const { latestOrcaSession } = await import('../bin/worker-skill-budget.mjs');
  const { mkdtempSync, rmSync, mkdirSync, writeFileSync, symlinkSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const root = mkdtempSync(join(tmpdir(), 'orca-project-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'sessions', '2026', '12', '31');
  mkdirSync(dir, { recursive: true });
  const id = '01234567-89ab-cdef-aaaa-bbbbbbbbbbbb';
  const path = join(dir, 'rollout-2026-12-31T01-02-03-' + id + '.jsonl');
  const now = 1798678923;
  const row = { id, path, cwd: process.cwd(), originator: 'orca_desktop', createdAt: now };
  const write = (metaId, events = log, file = path) => {
    const meta = { ...events[0], payload: { ...events[0].payload, id: metaId, timestamp: new Date(now * 1000).toISOString() } };
    writeFileSync(file, [meta, ...events.slice(1)].map(x => JSON.stringify(x)).join('\n'));
  };
  const read = list => latestOrcaSession(list, root, now + 60);
  write(id);
  assert.deepEqual(read([{ ...row, originator: 'codex_cli_rs' }, row]), orcaSession(log));
  for (const list of [[], [row, row], [{ ...row, cwd: '/' }], [{ ...row, createdAt: now - 86400 }],
    [{ ...row, createdAt: now + 600 }], [{ ...row, createdAt: now - 1 }],
    [{ ...row, path: join(root, 'other.jsonl') }]]) {
    assert.throws(() => read(list));
  }
  write('wrong');
  assert.throws(() => read([row]));
  write(id, log.slice(0, -1));
  assert.throws(() => read([row, { ...row, createdAt: now - 1 }]));
  rmSync(path);
  const outside = join(root, 'outside.jsonl');
  write(id, log, outside);
  symlinkSync(outside, path);
  assert.throws(() => read([row]));
  rmSync(path);
  write(id);
  const alias = join(dir, '..', '30');
  symlinkSync(dir, alias);
  assert.throws(() => read([{ ...row, path: path.replace(dir, alias) }]));
});

test('plugin refresh and repeated identities retain exact missing and unexpected counts', () => {
  const file = '/example/.codex/plugins/cache/account/tool/2/skills/guide/SKILL.md';
  const changed = { name: 'guide', path: file, enabled: true };
  const rows = [changed, { ...changed, name: 'extra' }, inventory[0], inventory[0]];
  const session = { entries: [
    JSON.stringify(['guide', file.replace('/2/', '/1/')]),
    JSON.stringify(['a', inventory[0].path]),
  ], warning: false, bytes: 100 };
  const mismatch = compareInventory(session, rows, () => false, path => path);
  assert.deepEqual(mismatch, {
    visible: 2, eligible: 4, explicitOnly: 0, bytes: 100, warning: false, matches: false,
    missing: 3, unexpected: 1, missingFromPluginCache: 2,
  });
  const ok = compare(log);
  assert.equal(ok.missing + ok.unexpected + ok.missingFromPluginCache, 0);
});
