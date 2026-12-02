import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import test from 'node:test';
import { bindCodebaseMemoryCli, queryContextGraph } from '../bin/context-graph.ts';
import { captureContextWorktree } from '../bin/context-worktree.ts';

const binary = process.env.CBM_CANARY_BINARY;

test('pinned Codebase Memory validates a live query and rejects source changed after indexing', {
  skip: !binary && 'Set CBM_CANARY_BINARY to the verified v0.12.1 artifact',
}, async (t) => {
  assert.ok(binary && isAbsolute(binary));
  const root = mkdtempSync(join(tmpdir(), 'context-graph-live-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const checkout = join(root, 'fixture');
  const home = join(root, 'home');
  mkdirSync(checkout);
  mkdirSync(home);
  const source = join(checkout, 'marker.ts');
  writeFileSync(source, 'export function graphMarker() { return 42; }\n');
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args]);
  git('init', '-q');
  git('add', 'marker.ts');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture');
  const options = {
    cwd: checkout,
    env: { PATH: process.env.PATH, HOME: home, XDG_CACHE_HOME: home, XDG_CONFIG_HOME: home, XDG_DATA_HOME: home },
    encoding: 'utf8' as const,
    timeout: 15_000,
  };
  assert.equal(execFileSync(binary, ['--version'], options).trim(), 'codebase-memory-mcp 0.12.1');
  const call = async (tool: string, args: Record<string, unknown>) =>
    JSON.parse(execFileSync(binary, ['cli', '--quiet', '--json', tool, JSON.stringify(args)], options));
  const project = 'live_graph_fixture';
  const indexedWorktree = captureContextWorktree('fixture', checkout);
  const indexed = await call('index_repository', { repo_path: checkout, name: project, mode: 'fast' });
  assert.equal(indexed.structuredContent.status, 'indexed');
  const coverage = await call('check_index_coverage', { project, paths: ['marker.ts'], format: 'json' });
  const input: Parameters<typeof queryContextGraph>[0] = {
    indexedWorktree, checkout, repoId: 'fixture', project,
    generation: coverage.structuredContent.metadata.generation,
    paths: ['marker.ts'], tool: 'search_graph', args: { name_pattern: 'graphMarker', limit: 5 },
    call: bindCodebaseMemoryCli(binary, checkout, options.env),
  };
  const found = await queryContextGraph(input);
  assert.match(JSON.stringify(found.structuredContent), /graphMarker/);

  writeFileSync(source, 'export function replacementMarker() { return 500; }\n');
  await assert.rejects(queryContextGraph(input), /dirtyFingerprint/);
  await assert.rejects(queryContextGraph({ ...input, indexedWorktree: captureContextWorktree('fixture', checkout) }), /path coverage is incomplete or stale/);
});
