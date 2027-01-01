import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const file = fileURLToPath(new URL('../bin/sync-paperclip-fleet.mjs', import.meta.url));
test('fleet catalog contains no gateway material or direct administrative writers', () => {
  const code = readFileSync(file, 'utf8');
  assert.equal(
    /authToken|OPENCLAW_AUTH_TOKEN|claimed-api-key|operator\.admin|runSql\(|unlinkSync|docker exec/.test(
      code,
    ),
    false,
  );
});
import {
  buildFleetPlan,
  reconcileTarget,
  resolveAssignments,
  syncAgentSkills,
  validateRoster,
} from '../bin/sync-paperclip-fleet.mjs';

const plan = buildFleetPlan();
const ceo = plan.agents.find((a) => a.openclawId === 'ceo');
const keyOf = (s) => (typeof s === 'string' ? s : s.key);
const snapshot = (keys) => ({
  supported: true,
  mode: 'persistent',
  warnings: [],
  desiredSkills: keys,
  entries: keys.map((key) => ({ key, state: 'installed', desired: true })),
});

function fixture() {
  const catalog = [...ceo.slugs, 'owner-local'].map((slug) => ({ slug, key: 'company/' + slug }));
  const pins = [{ key: 'company/owner-local', versionId: 'v1' }];
  const state = {
    companyId: plan.companyId,
    target: 'ceo',
    agentId: 'local-test',
    revision: 'one',
    status: 'idle',
    adapterType: 'openclaw_gateway',
    catalog,
    pins,
    snapshot: snapshot(pins.map(keyOf)),
    unrelated: 'preserved',
  };
  const writes = [];
  return {
    state,
    writes,
    read: () => structuredClone(state),
    authorize: (_, digest) => ({ approved: true, id: 'approval', digest }),
    compareAndApply(change, approval) {
      assert.equal(approval.approvalId, 'approval');
      assert.equal(change.revision, state.revision);
      const { desired } = change;
      writes.push(desired);
      Object.assign(state, {
        runtime: desired.runtime,
        profile: desired.profile,
        revision: 'two',
        snapshot: snapshot(desired.desiredSkills.map(keyOf)),
      });
    },
  };
}

test('offline import and CLI are quiet and portable', () => {
  const guide = readFileSync(new URL('../control-plane/CONTRACTS.md', import.meta.url), 'utf8');
  const rosterExamples = guide
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('node bin/sync-paperclip-fleet.mjs'));
  // Verify the example against the invocation below. Never evaluate commands from Markdown.
  assert.deepEqual(rosterExamples, ['node bin/sync-paperclip-fleet.mjs']);
  const placement = '../paperclip-operations/references/project-repositories.md';
  assert.ok(guide.includes('](' + placement + ')'));
  assert.ok(existsSync(new URL(placement, import.meta.url)));
  const opts = { encoding: 'utf8', cwd: '/', timeout: 20000 };
  const result = spawnSync(process.execPath, [file], opts);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.status, 'offline');
  assert.equal(report.agents, 29);
  assert.equal(report.runtimes, 35);
  assert.equal(report.skillReferences, 52);
  assert.equal(spawnSync(process.execPath, [file, '--apply', 'bad'], opts).status, 1);
  assert.equal(spawnSync(process.execPath, [file, '--all'], opts).status, 1);
  const imported = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `await import(${JSON.stringify(new URL('../bin/sync-paperclip-fleet.mjs', import.meta.url))})`,
    ],
    opts,
  );
  assert.equal(imported.status, 0, imported.stderr);
  assert.equal(imported.stdout, '');
});
test('every managed profile keeps its policy, identity and skills', () => {
  assert.deepEqual(ceo.slugs.slice(0, 5), [
    'operating-system',
    'goal-and-brief',
    'architecture-and-stack',
    'observability-and-growth',
    'trust-compliance',
  ]);
  for (const agent of plan.agents) {
    assert.equal(agent.content.split('EMDASH:POLICY:BEGIN').length, 2);
    assert.ok(agent.slugs.includes('paperclip'));
    assert.equal(new Set(agent.slugs).size, agent.slugs.length);
    assert.equal(
      plan.runtimes.find((r) => r.id === agent.openclawId).files['AGENTS.md'],
      agent.content,
    );
  }
  assert.equal(new Set(plan.runtimes.map((r) => r.workspace)).size, 35);
});
test('cycles and ambiguous runtime identities are rejected', () => {
  assert.throws(() => validateRoster([{ ...ceo, supervisorRole: 'CEO' }], []), /cycle/);
  assert.throws(() => validateRoster([ceo, ceo], []), /duplicate/);
  assert.throws(
    () => validateRoster([{ ...ceo, supervisorRole: 'unavailable' }], []),
    /supervisor/,
  );
});
test('scope, catalog, pins and failed snapshots stop planning before writes', async () => {
  for (const bad of [
    { companyId: 'other' },
    { target: 'other' },
    { status: 'terminated' },
    { status: 'paused' },
    { status: 'running' },
    { adapterType: 'unknown' },
    { pins: null },
    { pins: [{ key: 'other', versionId: 'v2' }] },
    { catalog: [] },
    { snapshot: { ...snapshot([]), warnings: ['failed'] } },
    { snapshot: { ...snapshot([]), mode: 'unsupported' } },
  ]) {
    const owner = fixture();
    Object.assign(owner.state, bad);
    await assert.rejects(reconcileTarget(owner, 'ceo'));
    assert.equal(owner.writes.length, 0);
  }
  const { state } = fixture();
  state.catalog.push({ slug: ceo.slugs[0], key: 'different' });
  assert.throws(() => resolveAssignments(ceo.slugs, state), /ambiguous/);
});
test('only reviewed drift is applied and replay is a no-op', async () => {
  const owner = fixture();
  const review = await reconcileTarget(owner, 'ceo');
  assert.equal(review.status, 'pending');
  assert.equal(owner.writes.length, 0);
  const result = await reconcileTarget(owner, 'ceo', review.digest);
  assert.equal(result.status, 'verified');
  assert.deepEqual(
    owner.writes[0].desiredSkills.find((s) => typeof s === 'object'),
    owner.state.pins[0],
  );
  assert.equal(owner.state.unrelated, 'preserved');
  const next = await reconcileTarget(owner, 'ceo');
  assert.equal(next.status, 'unchanged');
  assert.equal((await reconcileTarget(owner, 'ceo', next.digest)).status, 'unchanged');
  assert.equal(owner.writes.length, 1);
});
test('denial, review races, silent failures and lost pins cannot produce verification', async () => {
  for (const scenario of ['deny', 'race', 'noop', 'pins', 'stale', 'failed']) {
    const owner = fixture(),
      review = await reconcileTarget(owner, 'ceo');
    const apply = owner.compareAndApply;
    if (scenario === 'deny') owner.authorize = () => ({ approved: false });
    if (scenario === 'race')
      owner.authorize = (_, digest) => {
        owner.state.revision = 'changed';
        return { approved: true, id: 'a', digest };
      };
    if (scenario === 'noop') owner.compareAndApply = () => {};
    if (scenario === 'pins')
      owner.compareAndApply = (...args) => {
        apply(...args);
        owner.state.pins = [];
      };
    if (scenario === 'failed')
      owner.compareAndApply = (...args) => {
        apply(...args);
        owner.state.snapshot.entries[0].state = 'failed';
      };
    await assert.rejects(
      reconcileTarget(owner, 'ceo', scenario === 'stale' ? 'old' : review.digest),
    );
    if (['deny', 'race', 'stale'].includes(scenario)) assert.equal(owner.writes.length, 0);
  }
});
test('native skill transport verifies fresh installed entries after POST', async () => {
  const calls = [],
    input = fixture().state;
  const desired = resolveAssignments(ceo.slugs, input);
  const send = async (...args) => {
    calls.push(args);
    return calls.length === 1 ? input.snapshot : snapshot(desired.map(keyOf));
  };
  await syncAgentSkills(send, 'test', desired);
  assert.deepEqual(calls, [
    ['GET', '/api/agents/test/skills'],
    ['POST', '/api/agents/test/skills/sync', { desiredSkills: desired }],
    ['GET', '/api/agents/test/skills'],
  ]);
  await assert.rejects(
    syncAgentSkills(async () => snapshot([]), 'test', desired),
    /Unverified/,
  );
  await assert.rejects(syncAgentSkills(send, 'test', []));
});

test('a concurrent attachment is never detached and an installed set needs no post', async () => {
  const calls = [];
  const send = async (method) => {
    calls.push(method);
    return snapshot(['retained']);
  };
  await assert.rejects(syncAgentSkills(send, 'agent', ['different']), /Concurrent/);
  await syncAgentSkills(send, 'agent', ['retained']);
  assert.deepEqual(calls, ['GET', 'GET']);
});
test('project workspace reconciliation carries no specialist settings', async () => {
  const state = { companyId: plan.companyId, target: 'projectsites', revision: 'one' };
  const owner = {
    read: () => state,
    authorize: (_, digest) => ({ id: 'approval', approved: true, digest }),
    compareAndApply: ({ desired }) => {
      assert.deepEqual(Object.keys(desired), ['runtime']);
      state.runtime = desired.runtime;
      state.revision = 'two';
    },
  };
  const review = await reconcileTarget(owner, state.target);
  assert.equal((await reconcileTarget(owner, state.target, review.digest)).status, 'verified');
});

test('a consumer cannot change subsequent plans through shared nested arrays', () => {
  const first = buildFleetPlan();
  first.agents[0].fallbacks.length = 0;
  first.runtimes[0].model.fallbacks.length = 0;
  assert.deepEqual(buildFleetPlan(), plan);
  assert.ok(plan.agents[0].fallbacks.length > 0);
});

test('fleet CLI validates options and runtime before evaluating owner code', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'fleet owner # % '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const owner = join(dir, 'owner #1%.mjs');
  const marker = join(dir, 'events');
  writeFileSync(owner, `
    import { appendFileSync } from 'node:fs';
    const record = value => appendFileSync(new URL('./events', import.meta.url), value);
    record('init');
    export function read({ target }) {
      record(' ' + target);
      throw new Error('private fixture error');
    }
  `);
  const run = (...args) => spawnSync(process.execPath, [file, ...args], {
    cwd: dir, encoding: 'utf8', timeout: 20000,
  });
  const valid = ['--owner', owner, '--target', 'ceo'];
  for (const args of [
    ['--owner', owner, '--target', 'missing-runtime'],
    [...valid, '--apply', 'invalid'],
    [...valid, '--apply', 'a'.repeat(64), '--apply=' + 'b'.repeat(64)],
    [...valid, '--owner=' + owner],
    [...valid, '--target', 'ceo'],
    ['--plan', '--plan'],
  ]) {
    const result = run(...args);
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stdout, '');
    assert.equal(existsSync(marker), false, args.join(' '));
  }
  const result = run(...valid);
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stderr, /private fixture error/);
  assert.equal(readFileSync(marker, 'utf8'), 'init ceo');
});

test('sync owns the selected keys and pins before awaiting the first read', async () => {
  const selected = [{ key: 'retained', versionId: 'v1' }, 'new'];
  const expected = structuredClone(selected);
  let sent;
  const pending = syncAgentSkills(async (method, path, body) => {
    if (method === 'POST') sent = body.desiredSkills;
    return snapshot(sent ? expected.map(keyOf) : ['retained']);
  }, 'agent', selected);
  selected[0].versionId = 'v2';
  selected.shift();
  await pending;
  assert.deepEqual(sent, expected);
});

test('editing the POST payload cannot change the expected installation', async () => {
  const wanted = ['original', 'extra'];
  let written = false;
  await assert.rejects(syncAgentSkills(async (method, path, body) => {
    if (method === 'POST') {
      written = true;
      body.desiredSkills.pop();
    }
    return snapshot(['original']);
  }, 'agent', wanted), /Unverified/);
  assert.ok(written);
  assert.deepEqual(wanted, ['original', 'extra']);
});

test('malformed and sparse selections stop before any request', async () => {
  let calls = 0;
  for (const bad of [Array(1), ['a', , 'b'], [{ key: 'a', versionId: 'v1', extra: true }]]) {
    await assert.rejects(syncAgentSkills(async () => {
      calls++;
      return snapshot([]);
    }, 'agent', bad));
  }
  assert.equal(calls, 0);
});

test('native version detail must match owner pins and retained selections', async () => {
  for (const versionId of ['v2', null]) {
    const { state } = fixture();
    const [pin] = state.pins;
    state.snapshot.desiredSkillEntries = [{ ...pin, versionId }];
    assert.throws(() => resolveAssignments(ceo.slugs, state), /version/);
    const calls = [];
    await assert.rejects(syncAgentSkills(async method => {
      calls.push(method);
      return state.snapshot;
    }, 'agent', [pin, 'extra']), /version/);
    assert.deepEqual(calls, ['GET']);
  }
});

test('duplicate, incomplete and contradictory native details stop sync', async () => {
  const entry = { key: 'old', versionId: null };
  for (const detail of [[], [entry, entry], [{ key: 'other', versionId: null }], [{ key: 'old' }], null]) {
    await assert.rejects(syncAgentSkills(async () => ({
      ...snapshot(['old']), desiredSkillEntries: detail,
    }), 'agent', ['old']));
  }
});

test('post-write verification checks explicit pins and managed installation', async () => {
  const pin = { key: 'new', versionId: 'v1' };
  for (const fault of ['version', 'managed', 'duplicate', 'none']) {
    let posted = false;
    const send = async method => {
      if (method === 'POST') posted = true;
      if (!posted) return snapshot([]);
      const result = snapshot(['new']);
      result.desiredSkillEntries = [{ ...pin }];
      if (fault === 'version') result.desiredSkillEntries[0].versionId = 'v2';
      if (fault === 'managed') result.entries[0].managed = false;
      if (fault === 'duplicate') result.entries.push({ ...result.entries[0] });
      return result;
    };
    const operation = syncAgentSkills(send, 'agent', [pin]);
    if (fault === 'none') await operation;
    else await assert.rejects(operation);
    assert.ok(posted);
  }
});

test('a role cannot claim another specialist binding or reuse its profile', async () => {
  const reserved = plan.agents.find(a => a.existingId);
  const owner = fixture();
  owner.state.agentId = reserved.existingId.toUpperCase();
  await assert.rejects(reconcileTarget(owner, 'ceo'), /bound/);
  assert.deepEqual(owner.writes, []);
  const second = { ...plan.agents[1], supervisorRole: 'CEO' };
  assert.throws(() => validateRoster([ceo, { ...second, file: ceo.file }], []), /profile/);
  assert.throws(() => validateRoster([
    { ...ceo, existingId: 'same' }, { ...second, existingId: 'SAME' },
  ], []), /binding/);
});

test('unmanaged unrelated entries remain outside the requested skill set', async () => {
  const current = snapshot(['retained']);
  current.desiredSkillEntries = [{ key: 'retained', versionId: null }];
  current.entries.push({ key: 'external', desired: false, managed: false, state: 'external' });
  const result = await syncAgentSkills(async method => {
    assert.equal(method, 'GET');
    return current;
  }, 'agent', ['retained']);
  assert.equal(result, current);
});

test('installed fleet import loads bundled policy without running reconciliation', t => {
  const root = mkdtempSync(join(tmpdir(), 'fleet consumer-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bin = join(root, 'node_modules', 'fleet', 'bin');
  mkdirSync(join(bin, 'lib'), { recursive: true });
  for (const name of [
    'sync-paperclip-fleet.mjs',
    'manage-policy-blocks.ts',
    'cli-entrypoint.ts',
    'lib/plugin-typescript.mjs',
    'lib/product-instructions.mjs',
  ]) {
    copyFileSync(new URL('../bin/' + name, import.meta.url), join(bin, name));
  }
  const entry = pathToFileURL(join(bin, 'sync-paperclip-fleet.mjs'));
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(entry)})`], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, NODE_OPTIONS: '' },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
});

test('owner reads stop a mixed, truncated or repeated product policy before authorization',async ()=>{
 const runtime=plan.runtimes.find(r=>r.id==='ceo');
 const outsider=plan.runtimes.find(r=>r.id==='a11y').files['AGENTS.md'];
 const first=ceo.content.indexOf('<!-- swarml-shared-product');
 const suffix=ceo.content.slice(first);
 for(const invalid of [ceo.content+suffix,ceo.content.slice(0,-8),ceo.content.slice(0,first)+'<!-- swarml-shared-product',ceo.content.replace('swarml-ceo-maturity.v1','swarml-ceo-maturity.v2'),outsider]){
  for(const destination of ['profile','AGENTS.md','IDENTITY.md','SOUL.md']){
    const owner=fixture();
    owner.state.profile={instructions:ceo.content};
    owner.state.runtime=structuredClone(runtime);
    if(destination==='profile')owner.state.profile.instructions=invalid;
    else owner.state.runtime.files[destination]=invalid;
    await assert.rejects(reconcileTarget(owner,'ceo'),/product instruction/i);
    assert.equal(owner.writes.length,0);
  }
 }
 const other=fixture();
 other.state.target='projectsites';
 other.state.runtime=structuredClone(plan.runtimes.find(r=>r.id==='projectsites'));
 other.state.runtime.files['IDENTITY.md']=ceo.content;
 await assert.rejects(reconcileTarget(other,'projectsites'),/product instruction/i);
 assert.equal(other.writes.length,0);
});
test('a change to a live policy during approval blocks publication under an unchanged revision', async()=>{
 const owner=fixture();
 const review=await reconcileTarget(owner,'ceo');
 owner.authorize=(_,digest)=>{
   owner.state.profile={ instructions:'role\n<!-- swarml-ceo-maturity' };
   return {approved:true,id:'different',digest};
 };
 await assert.rejects(reconcileTarget(owner,'ceo',review.digest),/product instruction/i);
 assert.equal(owner.writes.length,0);
});

test('the only CEO role is the designated reporting root and canonical file',()=>{
 const agents=structuredClone(plan.agents);
 const chief=agents.find(row=>row.role==='ceo');
 const qa=agents.find(row=>row.role==='qa');
 chief.role='qa';qa.role='ceo';
 assert.throws(()=>validateRoster(agents,[]),/CEO/);
 assert.throws(()=>validateRoster([{...ceo,file:'reviewer.md'}],[]),/CEO/);
 assert.throws(()=>validateRoster([{...ceo,openclawId:'other'}],[]),/CEO/);
});
test('a clean managed projection is replayable but an invalid runtime identity cannot be repaired silently', async()=>{
 const owner=fixture();
 const first=await reconcileTarget(owner,'ceo');
 await reconcileTarget(owner,'ceo',first.digest);
 const original=structuredClone(owner.state.runtime);
 for (const corrupt of [{...original,id:'other'},{...original,files:[]},{...original,files:{'AGENTS.md':12}},{...original,files:{'AGENTS.md':'# Other owner'}}]){
  owner.state.runtime=corrupt;
  await assert.rejects(reconcileTarget(owner,'ceo'),/product instruction/i);
 }
 assert.equal(owner.writes.length,1);
});

test('a correct native role and other owner fields do not cause writes', async()=>{
 const owner=fixture();
 const review=await reconcileTarget(owner,'ceo');
 await reconcileTarget(owner,'ceo',review.digest);
 owner.state.profile.role='ceo';
 owner.state.profile.ownerLabel='private';
 assert.equal((await reconcileTarget(owner,'ceo')).status,'unchanged');
 assert.equal(owner.writes.length,1);
});
test('valid concurrent edits cannot be overwritten under a reused revision',async()=>{
 for(const phase of ['before','during']){
  const owner=fixture();
  const current=structuredClone(plan.runtimes.find(r=>r.id==='ceo'));
  const edit=prefix=>{
   current.files['AGENTS.md']=prefix+'\n'+ceo.content;
   owner.state.runtime=current;
   owner.state.profile={instructions:current.files['AGENTS.md'],role:'ceo'};
  };
  edit('before');
  const receipt=await reconcileTarget(owner,'ceo');
  if(phase==='before')edit('newer');
  else owner.authorize=(_,digest)=>{edit('newer');return {approved:true,id:'existing',digest}};
  await assert.rejects(reconcileTarget(owner,'ceo',receipt.digest),/Stale review|Target changed/);
  assert.equal(owner.writes.length,0);
 }
});
