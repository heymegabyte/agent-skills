import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const check = 'bin/check-route-health.mjs';

test('missing or faulty source routers fail even without an installed database', t => {
  const dir = mkdtempSync(join(tmpdir(), 'missing-router-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'bin'));
  cpSync(join(root, check), join(dir, check));
  cpSync(join(root, 'bin/lib'), join(dir, 'bin/lib'), { recursive: true });
  const run = () => spawnSync(process.execPath, [check, '--ci'], {
    cwd: dir, encoding: 'utf8', env: { HOME: dir, PATH: process.env.PATH },
  });
  assert.equal(run().status, 1);
  writeFileSync(join(dir, 'bin/skill-router.py'), 'print("{}")');
  assert.equal(run().status, 1);
});

test('the checkout routes both profiles with a real temporary index', () => {
  const result = spawnSync(process.execPath, [check, '--ci'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, EMDASH_ROUTER_BUDGET: '1', AGENT_SKILLS_ROOT: '/missing' },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /lean.*7\/7/);
  assert.match(result.stdout, /default.*7\/7/);
});

function promptPreview(t, prompt, model) {
  const dir = mkdtempSync(join(tmpdir(), 'site-hook-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, ANTHROPIC_MODEL: model,
    AGENT_SKILLS_ROOT: root, AGENT_SKILLS_STATE_ROOT: dir, AGENT_SKILLS_DISABLE_EMBEDDINGS: '1',
  };
  const result = spawnSync(process.execPath, ['bin/prompt-hydration-hook.mjs'], {
    cwd: root, encoding: 'utf8', timeout: 20000,
    input: JSON.stringify({ prompt, cwd: dir }), env,
  });
  assert.equal(result.status, 0, result.stderr);
  const context = JSON.parse(result.stdout).hookSpecificOutput.additionalContext;
  const section = context.split('## Skill router')[1].split('## Hydration entry support')[0];
  const entries = [...section.matchAll(/^- `([^`]+)`/gm)].map(match => match[1]);
  const full = spawnSync('python3', [
    'bin/skill-router.py', 'route', '--prompt-stdin', '--cwd', dir, '--pass', 'initial', '--offline',
  ], { cwd: root, env, encoding: 'utf8', timeout: 20000, input: prompt });
  assert.equal(full.status, 0, full.stderr);
  const plan = JSON.parse(full.stdout);
  assert.ok(entries.length > 0 && entries.length <= 3);
  assert.deepEqual(entries, plan.prompt_routes);
  assert.equal(new Set(entries).size, entries.length);
  for (const id of entries) assert.ok(plan.selected.some(row => row.id === id), id);
  return { section, entries, plan };
}

function siteHookSection(t, prompt, model) {
  const { section, plan } = promptPreview(t, prompt, model);
  assert.ok(plan.shortlist.length <= 15);
  for (const id of ['rules/website-build-manifest', '02-goal-and-brief',
    '16-cinematic-website-prime-directive', 'rules/website-build-doctrine',
    'rules/competitor-research', 'rules/verification-loop', 'rules/projectsites-cloudflare-first']) {
    assert.ok(plan.shortlist.includes(id), id);
    assert.ok(plan.selected.some(row => row.id === id), id);
  }
  return section;
}

for (const model of ['', 'deepseek']) {
  test(`Paperclip CEO can discover product guidance on ${model || 'default'}`, t => {
    const { entries } = promptPreview(t,
      'Paperclip CEO visual inspection of all products via theme.tools', model);
    assert.ok(entries.includes('paperclip-operations'));
  });

  test(`named specialists take priority over checkout suggestions on ${model || 'default'}`, t => {
    const { entries } = promptPreview(t,
      'Use $paperclip-operations, $content-seo and $stripe for Stripe checkout', model);
    assert.deepEqual(entries, ['paperclip-operations', '23-content-seo', 'skills/stripe']);
  });
}

test('a general billing mention preserves the CEO review priority', t => {
  const { entries, plan } = promptPreview(t,
    "Paperclip CEO visual inspection of a product's billing and homepage with Stripe", '');
  assert.equal(entries[0], 'paperclip-operations');
  assert.ok(plan.selected.some(row => row.id === 'rules/payments'));
});

test('the compact hook retains the complete lean website recovery plan', t => {
  siteHookSection(t, 'build a website for acme dental in newark nj', 'deepseek');
});

for (const model of ['', 'deepseek']) {
  test(`Stripe checkout guidance stays visible alongside social login on ${model || 'default'}`, t => {
    const section = siteHookSection(t, 'Build a website with Stripe checkout and social login', model);
    const selected = section.includes('- `rules/payments` — trigger-match');
    const deferred = section.split('\n').some(line =>
      line.startsWith('Deferred for budget.') && line.includes('`rules/payments`'));
    assert.notEqual(selected, deferred);
    if (!model) assert.ok(selected);
  });
}

function nativeHookFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'native hook # '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'bin'));
  for (const file of ['prompt-hydration-hook.mjs', 'maintenance-recursion.mjs']) {
    cpSync(join(root, 'bin', file), join(dir, 'bin', file));
  }
  writeFileSync(join(dir, 'bin/emdash-hydrate-prompt.mjs'), `
    import { readFileSync } from 'node:fs';
    const prompt = readFileSync(0, 'utf8');
    if (process.argv.includes(prompt)) process.exit(3);
    if (process.env.FAIL === 'hydrate') { console.error(prompt); process.exit(4); }
    console.log('fixture hydrated');
  `);
  writeFileSync(join(dir, 'bin/skill-router.py'), `
import json, os, sys
prompt = sys.stdin.buffer.read().decode('utf-8')
if os.environ.get('FAIL') == 'route':
    print(prompt, sys.argv, file=sys.stderr)
    sys.exit(5)
assert sys.argv[1:] == ['route', '--prompt-stdin', '--cwd', os.getcwd(), '--pass', 'initial', '--offline']
assert prompt in ('--offline', 'private-fragment 🚀')
extra = ['fixture','bad label','rules/one','rules/one','skills/two','three','four'] if os.environ.get('FAIL') == 'defer' else []
print(json.dumps({'selected': [{'id':'fixture','reason':'trigger-match'}], 'shortlist':['fixture'],
                  'dropped_for_budget':extra, 'deferred_references':extra + ['unverified']}))
`);
  return (input, fail = '') => spawnSync(process.execPath, ['bin/prompt-hydration-hook.mjs'], {
    cwd: dir, encoding: 'utf8', input, timeout: 10000,
    env: { HOME: dir, PATH: process.env.PATH, FAIL: fail },
  });
}

test('native routing sends option-like and multilingual prompts through stdin', t => {
  const run = nativeHookFixture(t);
  for (const request of [{ prompt: '--offline' }, { user_prompt: 'private-fragment 🚀' }]) {
    const result = run(JSON.stringify(request));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const hook = JSON.parse(result.stdout).hookSpecificOutput;
    assert.equal(hook.hookEventName, 'UserPromptSubmit');
    assert.match(hook.additionalContext, /fixture hydrated[\s\S]*fixture.*trigger-match/);
  }
});

test('native child failures never expose raw prompts', t => {
  const run = nativeHookFixture(t);
  for (const stage of ['route', 'hydrate']) {
    const result = run(JSON.stringify({ prompt: 'private-fragment 🚀' }), stage);
    assert.equal(result.status, 1);
    assert.doesNotMatch(result.stdout + result.stderr, /private-fragment|Command failed|Traceback/);
    assert.match(result.stderr, /hydration|routing/i);
  }
});

test('native intake rejects invalid records and bytes before maintenance suppression', t => {
  const run = nativeHookFixture(t);
  const maintenance = { triggerId: 'test', coveredTriggerIds: ['test'] };
  const valid = { prompt: 'private-fragment 🚀', maintenance };
  const invalid = Buffer.from(JSON.stringify(valid));
  invalid[invalid.indexOf('🚀')] = 255;
  for (const input of [invalid, 'null', '[]', JSON.stringify({ ...valid, cwd: '' }),
    JSON.stringify({ ...valid, maintenance: [] }), JSON.stringify({ ...valid, prompt: 1, user_prompt: 'fallback' })]) {
    const result = run(input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /private-fragment|TypeError|SyntaxError/);
  }
});

test('a lean site request distinguishes the primary skill from deferred integration guidance', t => {
  const dir = mkdtempSync(join(tmpdir(), 'site-deferred-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, ['bin/prompt-hydration-hook.mjs'], {
    cwd: root, encoding: 'utf8', timeout: 20000,
    input: JSON.stringify({ prompt: 'site generation', cwd: dir }),
    env: {
      PATH: process.env.PATH, HOME: process.env.HOME, ANTHROPIC_MODEL: 'deepseek',
      AGENT_SKILLS_ROOT: root, AGENT_SKILLS_STATE_ROOT: dir, AGENT_SKILLS_DISABLE_EMBEDDINGS: '1',
    },
  });
  assert.equal(result.status, 0, result.stderr);
  const section = JSON.parse(result.stdout).hookSpecificOutput.additionalContext.split('## Skill router')[1];
  assert.match(section, /^- `15-site-generation` — trigger-match/m);
  const secondary = '28-cf-integrations-reference';
  const selected = section.includes('- `' + secondary + '`');
  const deferred = section.includes('Deferred for budget. Read on demand if needed — `' + secondary + '`');
  assert.notEqual(selected, deferred);
});

test('deferred hook references are bounded, distinct, safe and confirmed dropped', t => {
  const result = nativeHookFixture(t)(JSON.stringify({ prompt: '--offline' }), 'defer');
  assert.equal(result.status, 0, result.stderr);
  const context = JSON.parse(result.stdout).hookSpecificOutput.additionalContext;
  const line = context.split('\n').find(text => text.startsWith('Deferred for budget.'));
  assert.equal(line, 'Deferred for budget. Read on demand if needed — `rules/one`, `skills/two`, `three`');
});
