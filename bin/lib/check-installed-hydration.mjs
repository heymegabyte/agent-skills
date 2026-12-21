/** Verify the release at the dependency path used by real npm consumers. */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import { verifyInstalled } from './package-inventory.mjs';

export function checkInstalledHydration(destination, archive, packed) {
  const consumer = join(destination, 'npm consumer');
  const home = join(destination, 'empty home');
  const project = join(consumer, 'project');
  mkdirSync(project, { recursive: true });
  mkdirSync(home);
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({ name: 'fixture', private: true }));
  writeFileSync(join(project, 'README.md'), '# Fixture\n');
  const userBase = execFileSync('python3', ['-c', 'import site; print(site.getuserbase())'], { encoding: 'utf8' }).trim();
  const env = {
    PATH: [dirname(process.execPath), process.env.PATH].join(delimiter),
    HOME: home,
    PYTHONUSERBASE: userBase,
    AGENT_SKILLS_STATE_ROOT: join(home, 'state'),
    AGENT_SKILLS_DISABLE_EMBEDDINGS: '1',
    npm_config_update_notifier: 'false',
    npm_config_cache: join(home, 'npm-cache'),
  };
  const opts = { env, cwd: consumer, encoding: 'utf8', timeout: 30000, maxBuffer: 4 * 1024 * 1024 };
  execFileSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', archive], opts);
  const modules = join(consumer, 'node_modules');
  const cli = join(modules, '.bin', 'emdash-hydrate-prompt');
  const bin = join(modules, '@heymegabyte', 'agent-skills', 'bin');
  verifyInstalled(join(destination, 'package'), dirname(bin), packed);
  const starter = join(bin, '..', 'templates', 'qa-report.json');
  const qa = spawnSync(process.execPath, [join(bin, 'check-qa-report.mjs'), starter, starter], opts);
  assert.equal(qa.status, 2, qa.stderr);
  const draft = JSON.parse(qa.stdout);
  assert.equal(draft.status, 'invalid');
  assert.match(draft.error, /release/);
  assert.match(execFileSync(process.execPath, [join(bin, 'check-theme-tools-skill-integration.mjs')], opts), /PASS/);
  const brand = join(bin, '..', '15-site-generation', 'validate-brand-colors.mjs');
  writeFileSync(join(project, 'index.html'), '<head><meta name="theme-color" content="#123456"></head>');
  writeFileSync(join(project, '_brand.json'), JSON.stringify({
    primary: '#123456', secondary: '#ffffff', source_primary: '#123456', color_source: 'source_css',
  }));
  assert.match(execFileSync(process.execPath, [brand, project], opts), /primary=#123456/);
  const missing = spawnSync(process.execPath, [join(bin, '..', '15-site-generation', 'validate-source-fidelity.mjs'), project], opts);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /_source_screenshot[.]png/);
  for (const [entry, message] of [['blog-import', /Specify --source/], ['enhance-blog-posts', /Blog data file not found/]]) {
    const result = spawnSync(process.execPath, [join(bin, '..', '15-site-generation', entry + '.mjs')], opts);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
  }
  const prompt = 'Fix a typo in the README';
  const input = JSON.stringify({ prompt, cwd: project });
  const help = execFileSync(cli, ['--help'], opts);
  assert.match(help, /emdash-hydrate-prompt/);
  const direct = JSON.parse(execFileSync(cli, ['--prompt-stdin', '--checkout', project, '--format', 'json'], { ...opts, input: prompt }));
  assert.equal(direct.stage, 'Prompt Hydration');
  assert.ok(direct.hydrationId);
  const wrapper = JSON.parse(execFileSync(process.execPath, [join(bin, 'prompt-hydration-entry.mjs'), '--harness', 'codex'], { ...opts, input }));
  assert.equal(wrapper.status, 'hydrated');
  assert.equal(wrapper.route, direct.route);
  assert.equal(wrapper.hydrationId, direct.hydrationId);
  const siteRequest = JSON.stringify({ prompt: 'build a website for acme dental in newark nj', cwd: project });
  const plugin = dirname(bin);
  const manifest = JSON.parse(readFileSync(join(plugin, 'hooks/hooks.json'), 'utf8'));
  const runHook = (event, executable, path, input = '{}') => {
    const groups = manifest.hooks[event];
    assert.equal(groups.length, 1);
    assert.equal(groups[0].hooks.length, 1);
    const handler = groups[0].hooks[0];
    assert.equal(handler.type, 'command');
    assert.equal(handler.command, executable + ' "${CLAUDE_PLUGIN_ROOT}/' + path + '"');
    // Execute only the exact packaged command verified above.
    return execFileSync('sh', ['-c', handler.command], {
      ...opts, input, cwd: project, env: { ...env, CLAUDE_PLUGIN_ROOT: plugin },
    });
  };
  const hook = JSON.parse(runHook('UserPromptSubmit', 'node', 'bin/prompt-hydration-hook.mjs', siteRequest));
  assert.equal(hook.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.match(hook.hookSpecificOutput.additionalContext, /## Skill router[\s\S]*rules\/website-build-manifest/);
  const change = join(project, 'openspec/changes/fixture');
  mkdirSync(change, { recursive: true });
  writeFileSync(join(change, 'owner.json'), JSON.stringify({ changeId: 'fixture', owner: 'local-test', state: 'active' }));
  assert.match(runHook('SessionStart', 'bash', 'hooks/openspec-ownership-session-start.sh'), /fixture\tlocal-test\tactive/);
  assert.match(runHook('PreCompact', 'bash', 'hooks/openspec-ownership-precompact.sh'), /Before compaction/);
  const settings = join(home, '.claude');
  mkdirSync(settings, { recursive: true });
  writeFileSync(join(settings, 'settings.json'), JSON.stringify({ enabledPlugins: { 'claude-skills@claude-skills': true } }));
  writeFileSync(join(settings, '.last-update-result.json'), JSON.stringify({ timestamp: new Date().toISOString() }));
  execFileSync('python3', [join(bin, 'skill-router.py'), 'sync-metadata'], opts);
  const health = spawnSync(process.execPath, [join(bin, 'doctor.mjs'), '--json'], opts);
  assert.equal(health.status, 0, health.stdout + health.stderr);
  assert.equal(JSON.parse(health.stdout).ok, true);
  for (const [args, message] of [
    [['--prompt-stdin', '--format', 'json'], /Missing --prompt/],
    [['--prompt', prompt, '--format'], /Missing --format/],
    [['--prompt', prompt, '--checkout', '--cascade'], /Missing --checkout/],
    [[prompt, '--prompt-stdin'], /only one prompt/],
    [[prompt, '--unknown'], /Unknown option/],
    [[prompt, '--openspec-out'], /Missing --openspec-out/],
  ]) {
    const invalid = spawnSync(cli, args, { ...opts, input: '   ' });
    assert.equal(invalid.status, 1);
    assert.equal(invalid.stdout, '');
    assert.match(invalid.stderr, message);
  }
  console.log('Verified installed npm CLI, explicit wrapper, all three hooks and plugin doctor');
}
