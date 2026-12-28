import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const load = (path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const manifest = load('package.json');
const lock = load('package-lock.json');

test('Paperclip tooling is explicit on the controller and optional on a worker', () => {
  const root = lock.packages[''];
  for (const name of ['paperclipai', '@paperclipai/plugin-sdk', '@paperclipai/adapter-utils']) {
    assert.equal(manifest.dependencies[name], undefined);
    assert.equal(manifest.bundleDependencies.includes(name), false);
    assert.match(manifest.peerDependencies[name], /^\d{4}\.\d+\.\d+$/);
    assert.equal(manifest.peerDependenciesMeta[name].optional, true);
    assert.equal(root.peerDependencies[name], manifest.peerDependencies[name]);
    assert.equal(root.peerDependenciesMeta[name].optional, true);
  }
  assert.deepEqual(manifest.dependencies, root.dependencies);
  assert.deepEqual(manifest.bundleDependencies, root.bundleDependencies);
});

test('both projected editorial links work with an empty home in an isolated consumer', () => {
  const { mkdtempSync, cpSync, rmSync, mkdirSync } = fs;
  const root = mkdtempSync(join(tmpdir(), 'portable-brand-'));
  try {
    const home = join(root, 'empty-home');
    mkdirSync(home);
    const guide = 'skills/blog-publishing/SKILL.md';
    const variants = [
      '09-brand-and-content-system/SKILL.md',
      '.agents/skills/09-brand-and-content-system.md',
      '.agents/skills/brand-and-content-system/SKILL.md',
    ];
    const dir = join(root, 'consumer');
    for (const file of [guide, ...variants]) {
      cpSync(new URL('../' + file, import.meta.url), join(dir, file));
    }
    const inspect = `
      const fs = require('node:fs');
      const path = require('node:path');
      const assert = require('node:assert/strict');
      assert.deepEqual(fs.readdirSync(require('node:os').homedir()), []);
      for (const file of process.argv.slice(1)) {
        const text = fs.readFileSync(file, 'utf8');
        assert.ok(!text.includes('~/.agentskills/skills/blog-publishing/'));
        const target = text.split('Always load [the blog publishing guide](').at(1)?.split(')')[0];
        assert.ok(target, file);
        assert.equal(fs.realpathSync(path.join(path.dirname(file), target)), fs.realpathSync('skills/blog-publishing/SKILL.md'));
      }`;
    execFileSync(process.execPath, ['-e', inspect, ...variants], {cwd: dir, env: {HOME: home}});
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
});
