import { runParallelTriadSync } from '../bin/triad-end-of-turn-sync.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  rmSync,
  readFileSync,
  existsSync,
  chmodSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  CANONICAL_PROJECT_MAP,
  PAPERCLIP_COMPANY_ID,
  PAPERCLIP_SPECIALIST_AGENTS,
  buildPaperclipIssuePayload,
  validateOpenSpecChange,
  deduplicatePaperclipIssuesByMarker,
  syncChangeToPaperclip,
} from '../bin/openspec-paperclip-sync.ts';

const name = 'agent-skills';
const marker = '[openspec:agent-skills:build-guide]';
const projectId = CANONICAL_PROJECT_MAP[name]!.projectId;
const companyId = PAPERCLIP_COMPANY_ID;
function fixture(t: import('node:test').TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'paperclip-sync-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = join(root, name);
  const change = join(repo, 'openspec/changes/build-guide');
  mkdirSync(change, { recursive: true });
  const put = (file: string, body: string) => writeFileSync(join(change, file), body);
  put('proposal.md', '# Proposal: Build a guide\n\n**Architect:** codex\n');
  put('design.md', '# Design\n');
  put('tasks.md', '- [x] published\n- [ ] pending\n');
  const check = () => validateOpenSpecChange(repo, 'build-guide');
  return { root, repo, change, put, check };
}

test('project catalog has unique project IDs and known specialists', (t) => {
  const { repo } = fixture(t);
  const ids = new Set();
  for (const [key, mapping] of Object.entries(CANONICAL_PROJECT_MAP)) {
    assert.match(mapping.projectId, /^[a-f0-9-]{36}$/);
    assert.equal(ids.has(mapping.projectId), false);
    ids.add(mapping.projectId);
    assert.equal(mapping.githubRepo.split('/')[1], key);
    assert.ok(
      Object.values(PAPERCLIP_SPECIALIST_AGENTS).some((x) => x === mapping.defaultAssigneeAgentId),
    );
    const result = validateOpenSpecChange(repo, 'build-guide', key);
    assert.equal(
      result.deepLinks.tasksUrl,
      'https://github.com/' +
        mapping.githubRepo +
        '/blob/' +
        mapping.defaultBranch +
        '/openspec/changes/build-guide/tasks.md',
    );
  }
});

test('declarations and prose cannot prove authorship or completed work', (t) => {
  const { put, check } = fixture(t);
  put('tasks.md', '~~~md\n- [x] example\n~~~\n* [X] valid\n1. [ ] another\n- [ ]  \n');
  const result = check();
  assert.equal(result.valid, true);
  assert.deepEqual([result.completedTasks, result.totalTasks], [1, 2]);
  const payload = buildPaperclipIssuePayload(result);
  assert.equal(payload.assigneeAgentId, PAPERCLIP_SPECIALIST_AGENTS.architect);
  assert.doesNotMatch(payload.description, /verified non-OpenCode/);
  put('proposal.md', '# Title\n');
  assert.equal(check().architect, 'undeclared');
  put('proposal.md', '# Title\n**Architect:** opencode\n');
  put('design.md', '# Architecture\n**Architect:** codex\n');
  assert.equal(check().valid, false);
  put('proposal.md', '# Title\n**Architect:** codex / deepseek-v4-pro\n');
  assert.equal(check().valid, false);
  put(
    'proposal.md',
    '# Title\n**Architect:** claude / antigravity (hydrated frontier context — non-OpenCode spec)\n',
  );
  assert.equal(check().valid, true);
  put('tasks.md', '- [x]    \n');
  assert.equal(check().valid, false);
});

test('no delivery on preview, including successful CLI previews', (t) => {
  const { check, repo } = fixture(t);
  const result = syncChangeToPaperclip(check(), { dryRun: true });
  assert.equal(result.action, 'dry-run');
  assert.equal(result.synced, false);
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ['bin/openspec-paperclip-sync.ts', ...args], {
      env: { PATH: repo, HOME: repo },
      encoding: 'utf8',
    });
  const preview = run('--dry-run', '--change', 'build-guide', '--repo', repo);
  assert.equal(preview.status, 0);
  assert.equal(JSON.parse(preview.stdout).sync.synced, false);
  assert.notEqual(run('--repo', repo, '--dry-run').status, 0);
  assert.notEqual(run('--repo', repo, '--change', 'build-guide', '--dry-run', '--typo').status, 0);
});

test('exact marker, stable dates, distinct IDs and exact notes', () => {
  const note = '<!-- HUMAN_NOTES_START -->\n  Keep formatting  \n';
  const hits = [
    { id: 'x', title: 'mentions ' + marker },
    { id: 'a', title: marker + ' invalid date', createdAt: 'invalid' },
    {
      id: 'z',
      title: marker + ' actual',
      description: 'body\n' + note,
      createdAt: '2020-01-01T00:00:00Z',
    },
    { id: 'z', title: marker + ' actual', createdAt: '2020-01-01T00:00:00Z' },
    { id: 'b', title: marker + ' other' },
  ];
  const result = deduplicatePaperclipIssuesByMarker(hits, marker, 'generated');
  assert.equal(result.canonicalIssue?.id, 'z');
  assert.deepEqual(result.duplicateIssueIds, ['a', 'b']);
  assert.equal(result.mergedDescription, 'generated\n\n' + note);
});

test('offline remote transport stops at ambiguous reads and confirms a single mutation', (t) => {
  const { root, check } = fixture(t);
  const initial = {
    id: 'row-2',
    title: marker + ' existing',
    status: 'in_progress',
    description: 'old\n<!-- HUMAN_NOTES_START -->\nmy note  \n',
    createdAt: '2024-02-01T00:00:00Z',
    companyId,
    projectId,
  };
  const write = (name: string, source: string) => {
    const path = join(root, name);
    writeFileSync(path, '#!' + process.execPath + '\n' + source);
    chmodSync(path, 0o700);
  };
  write(
    'ssh',
    `const {spawnSync}=require('node:child_process');
 const body=require('node:fs').readFileSync(0);
 const result=spawnSync(process.execPath,['--input-type=commonjs','-'],{input:body,encoding:'utf8'});
 process.stdout.write(result.stdout);
 process.exitCode=result.status??1;`,
  );
  write(
    'paperclipai',
    `const fs=require('node:fs');
 const [scope,verb,id]=process.argv.slice(2);
 const opt=k=>process.argv[process.argv.indexOf('--'+k)+1];
 const file=k=>__dirname+'/'+k;
 const state=JSON.parse(fs.readFileSync(file('input.json')));
 const reply=x=>process.stdout.write(JSON.stringify(x));
 const written=fs.existsSync(file('written'));
 if(scope!=='issue')process.exit(2);
 if(verb==='list'){
   if(state.fail)process.exit(1);
   reply(state.rows);
 }else if(verb==='get'){
   if(written)reply(state.mismatch?{...state.previous,id:'other'}:JSON.parse(fs.readFileSync(file('written'))));
   else reply(state.previous);
 }else{
   if(written)process.exit(3);
   const row={...state.previous,id:verb==='create'?'row-1':id,title:opt('title'),description:opt('description'),status:process.argv.includes('--status')?opt('status'):state.previous.status,updatedAt:'today',verb};
   if(process.argv.includes('--goal-id'))row.goalId=opt('goal-id');
   if(state.truncate)row.description=row.description.slice(0,16);
   fs.writeFileSync(file('written'),JSON.stringify(row));
   reply(state.invalid?{nested:{id:'bad'}}:row);
 }`,
  );
  const file = join(root, 'written');
  const prior = process.env.PATH;
  process.env.PATH = root;
  try {
    const go = (rows: unknown, extra: Record<string, unknown> = {}) => {
      rmSync(file, { force: true });
      writeFileSync(
        join(root, 'input.json'),
        JSON.stringify({ previous: initial, rows, ...extra }),
      );
      return syncChangeToPaperclip(check(), { paperclipHost: 'fixture' });
    };
    for (const rows of [
      {},
      null,
      [{}],
      { items: [], hasMore: true },
      Array.from({ length: 500 }, (_, i) => ({ ...initial, id: 'row-' + i })),
    ]) {
      assert.equal(go(rows).action, 'failed');
      assert.equal(existsSync(file), false);
    }
    assert.equal(go([], { fail: true }).synced, false);
    assert.equal(existsSync(file), false);
    const created = go([]);
    assert.equal(created.action, 'created');
    assert.equal(created.issueId, 'row-1');
    const result = go([
      { ...initial, id: 'row-3', createdAt: '2025-01-01' },
      { ...initial, description: null },
    ]);
    assert.equal(result.action, 'updated');
    assert.equal(result.issueId, 'row-2');
    const after = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(after.verb, 'update');
    assert.equal(after.status, 'in_progress');
    assert.deepEqual(result.duplicateIssueIds, ['row-3']);
    assert.equal(go([after], { previous: after }).action, 'unchanged');
    assert.equal(existsSync(file), false);
    assert.equal(go([initial], { previous: { ...initial, projectId: undefined } }).synced, false);
    assert.equal(existsSync(file), false);
    assert.equal(
      go([initial], { previous: { ...initial, description: 'Original notes' } }).action,
      'updated',
    );
    assert.ok(JSON.parse(readFileSync(file, 'utf8')).description.endsWith('Original notes'));
    assert.ok(after.description.endsWith('<!-- HUMAN_NOTES_START -->\nmy note  \n'));
    assert.equal(go([], { invalid: true }).synced, false);
    assert.equal(go([], { mismatch: true }).synced, false);
    assert.equal(go([], { truncate: true }).synced, false);
    assert.equal(go([initial], { previous: { ...initial, hiddenAt: 'today' } }).synced, false);
    assert.equal(existsSync(file), false);
    const mapping = CANONICAL_PROJECT_MAP[name]!;
    const saved = mapping.goalId;
    try {
      mapping.goalId = 'goal-1';
      assert.equal(go([]).action, 'created');
      assert.equal(JSON.parse(readFileSync(file, 'utf8')).goalId, 'goal-1');
      assert.equal(go([initial], { previous: { ...initial, goalId: 'goal-2' } }).synced, false);
      assert.equal(existsSync(file), false);
    } finally {
      if (saved === undefined) delete mapping.goalId;
      else mapping.goalId = saved;
    }
  } finally {
    process.env.PATH = prior;
  }
});

test('a checked task list does not authorize closure or publication', (t) => {
  const { check, put } = fixture(t);
  put('tasks.md', '- [x] 1.1 Completed checklist\n');
  const payload = buildPaperclipIssuePayload(check());
  assert.equal(payload.status, 'todo');
  assert.match(payload.description, /1 \/ 1.*checked/);
  assert.doesNotMatch(
    payload.description,
    /gh pr|merge the PR|deploy to production|respond on-thread|delete-branch|tasks completed/,
  );
  assert.match(payload.description, /delivery evidence/i);
});

test('triad previews distinguish valid plans from failed and missing targets', async (t) => {
  const { repo } = fixture(t);
  const target = { repoPath: repo, repoName: name, changeId: 'build-guide' };
  const preview = await runParallelTriadSync([target]);
  assert.equal(preview.ok, true);
  assert.equal(preview.syncResults[0]?.sync.synced, false);
  assert.equal(preview.syncResults[0]?.sync.action, 'dry-run');
  const mixed = await runParallelTriadSync([
    target,
    { ...target, repoPath: join(repo, 'missing') },
  ]);
  assert.equal(mixed.ok, false);
  assert.deepEqual(
    mixed.syncResults.map((result) => result.sync.action),
    ['dry-run', 'failed'],
  );
  assert.equal((await runParallelTriadSync([])).ok, false);
});
