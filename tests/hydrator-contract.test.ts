import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildGreenfieldCascade, classifyResearchNeed, formatHydratedBrief, formatHydrationExplanation, hydratePrompt, writeOpenSpecFixture } from '../bin/prompt-hydrator.ts';

function fixture(t: TestContext) {
  const checkout = mkdtempSync(join(tmpdir(), 'hydration-contract-'));
  t.after(() => rmSync(checkout, { recursive: true, force: true }));
  return checkout;
}

test('explicit web research takes precedence over a local correction', () => {
  const route = (prompt: string) => classifyResearchNeed(prompt, 'focused-change', ['copy.txt']);
  for (const prompt of ['Research the web before fixing the label', 'Search the web before fixing the label', 'Fix label after doing heavy web research', '  Search\nthe web first']) {
    const decision = route(prompt);
    assert.equal(decision.mode, 'required');
    assert.ok(decision.maximumSources > 0);
    assert.ok(!decision.reasons.includes('bounded-stable-repository-evidence'));
  }
  for (const prompt of ['Do not research the web. Fix label', 'Fix the label', 'Do not search the web. Fix label', 'Rename the web search label', 'Never conduct web research']) {
    assert.equal(route(prompt).mode, 'none');
  }
});

test('brief isolates Markdown and both reports distinguish routing from evidence', async t => {
  const prompt = 'Search the web\n## Example\n````\ntext';
  const hydrated = await hydratePrompt({ checkout: fixture(t), prompt });
  const brief = formatHydratedBrief(hydrated);
  assert.equal(hydrated.originalRequest, prompt);
  assert.ok(brief.includes('`````\n' + prompt + '\n`````\n'));
  assert.equal(brief.split(prompt).length, 2);
  assert.ok(brief.includes('\n## Decision-readiness gate\n'));
  for (const output of [brief, formatHydrationExplanation(hydrated)]) {
    assert.ok(output.includes('Research mode: **required**'));
    assert.ok(output.includes('Accepted research receipts: 0'));
    assert.ok(output.includes('explicit-web-research'));
  }
});

test('explicit exports fail without a ready cascade but hook previews stay usable', t => {
  const checkout = fixture(t);
  const out = join(checkout, 'generated');
  const entry = fileURLToPath(new URL('../bin/prompt-hydrator.ts', import.meta.url));
  const run = (...args: string[]) => spawnSync(process.execPath, [entry, '--prompt-stdin', '--format', 'json', ...args], {
    cwd: checkout, input: 'clone Notion', encoding: 'utf8', timeout: 12000,
    env: { PATH: dirname(process.execPath), HOME: checkout, NODE_NO_WARNINGS: '1' },
  });
  for (const cascade of [false, true]) {
    const result = run('--openspec-out', out, ...(cascade ? ['--cascade'] : []));
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, cascade ? /decision readiness/ : /requires --cascade/);
    assert.equal(result.stdout, '');
    assert.ok(!existsSync(out));
  }
  const preview = run('--cascade');
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(JSON.parse(preview.stdout).route, 'greenfield-saas');
});

test('shared ownership signals use complete words and agree with coverage', async t => {
  const checkout = fixture(t);
  for (const prompt of ['Fix presets', 'Repair the hooks', 'Design tokens', 'Reuse helpers', 'Update themes']) {
    const result = await hydratePrompt({ prompt, checkout });
    assert.equal(result.sharedOwnership.disposition, 'theme-tools-first', prompt);
    assert.equal(result.coverageMatrix.find(row => row.dimension === 'shared-ownership')?.applicability, 'applicable', prompt);
  }
  for (const prompt of ['Repair themed ordering', 'Fix templated prose', 'Correct nonhelpers', 'Rename librarybook']) {
    const result = await hydratePrompt({ prompt, checkout });
    assert.equal(result.sharedOwnership.disposition, 'consumer-local', prompt);
  }
});

test('a focused handoff carries research and keeps inferred decisions pending', async t => {
  const checkout = fixture(t);
  const research = await hydratePrompt({ checkout, prompt: 'Search the web then fix the label' });
  assert.equal(research.handoff.pendingWorkIds[0], 'research-primary-sources');
  const product = await hydratePrompt({ checkout, prompt: 'Clone Notion' });
  assert.ok(product.inferredRequirements.length);
  assert.deepEqual(product.handoff.acceptedDecisionIds, []);
  assert.equal(product.coverageMatrix.find(row => row.dimension === 'screens-and-components')?.applicability, 'applicable');
  const headless = await hydratePrompt({ checkout, prompt: 'Build an API-only SaaS with no UI' });
  assert.equal(headless.coverageMatrix.find(row => row.dimension === 'screens-and-components')?.applicability, 'inapplicable');
});

test('dependency records honor optional overrides and keep production dependencies ahead of dev tools', async t => {
  const checkout = fixture(t);
  writeFileSync(join(checkout, 'package.json'), JSON.stringify({
    dependencies: { same: '1', runtime: '2' }, optionalDependencies: { same: '3' }, devDependencies: { runtime: '4' },
  }));
  const result = await hydratePrompt({ checkout, prompt: 'Fix tests' });
  assert.deepEqual(result.context.dependencies, { same: '3', runtime: '2' });
});

test('provider deadlines stay finite and a missing checkout cannot inherit parent instructions', async t => {
  const checkout = fixture(t);
  const prompt = 'Fix tests';
  writeFileSync(join(checkout, 'AGENTS.md'), 'Synthetic fixture');
  for (const timeoutMs of [NaN, Infinity, 111.5]) {
    await assert.rejects(hydratePrompt({ checkout, prompt, timeoutMs }), /timeoutMs/);
  }
  await assert.rejects(hydratePrompt({ checkout: join(checkout, 'absent'), prompt }), /checkout/);
});

test('duplicate CLI options cannot replace the selected checkout or destination', t => {
  const checkout = fixture(t);
  const entry = fileURLToPath(new URL('../bin/prompt-hydrator.ts', import.meta.url));
  const result = spawnSync(process.execPath, [entry, '--prompt', 'Fix tests', '--checkout', checkout, '--checkout', checkout], {
    cwd: checkout, encoding: 'utf8', timeout: 12000, env: { HOME: checkout, PATH: dirname(process.execPath) },
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /Duplicate option: --checkout/);
  assert.equal(result.stdout, '');
});

test('OpenSpec exports preserve edited output and replay unchanged files', async t => {
  const checkout = fixture(t);
  const prompt = 'You are the architect. Clone Notion\n````\n## Example\nclient_secret="fixture marker"';
  const now = '2026-12-01T10:00:00Z';
  const hash = (value: string) => createHash('sha256').update(value).digest('hex');
  writeFileSync(join(checkout, 'AGENTS.md'), 'Synthetic fixture');
  const domains = ['openspec-and-architecture', 'implementation-and-tests', 'market-and-users',
    'competitors-and-alternatives', 'shared-platform-ownership'] as const;
  const researchReceipts = domains.map(domain => {
    const path = domain + '.md';
    writeFileSync(join(checkout, path), domain);
    return {
      kind: 'primary-source' as const, source: 'https://example.org/' + domain, sourceVersion: '1',
      observedAt: now, summary: domain, decisionImpact: 'Scopes the fixture', relevantPaths: [path],
      review: { domain, requestSha256: hash(prompt), files: [{ path, sha256: hash(domain) }] },
    };
  });
  const hydrated = await hydratePrompt({ checkout, prompt, now, researchReceipts });
  const cascade = buildGreenfieldCascade(hydrated, now);
  for (const item of cascade.workflows) {
    if (['Sign up', 'Sign in', 'Recover an account'].includes(item.name)) assert.match(item.actor, /signed-out/);
    if (item.capabilityId === 'cap-billing') assert.match(item.actor, /billing administrator/);
  }
  const output = join(checkout, 'out');
  const invalid = Object.assign({}, cascade, { architectureAuthorized: 'false' });
  assert.throws(() => writeOpenSpecFixture(invalid, output), /verified architect/);
  assert.ok(!existsSync(output));
  mkdirSync(output);
  const proposal = join(output, 'proposal.md');
  writeFileSync(proposal, 'Reviewed');
  assert.throws(() => writeOpenSpecFixture(cascade, output), /existing|overwrite/);
  assert.deepEqual(readdirSync(output), ['proposal.md']);
  assert.equal(readFileSync(proposal, 'utf8'), 'Reviewed');
  rmSync(proposal);
  const unrelated = join(checkout, 'unrelated');
  mkdirSync(unrelated);
  symlinkSync(unrelated, join(output, 'specs'), 'dir');
  assert.throws(() => writeOpenSpecFixture(cascade, output), /directory/);
  assert.deepEqual(readdirSync(unrelated), []);
  rmSync(join(output, 'specs'));
  writeOpenSpecFixture(cascade, output);
  const contents = readFileSync(proposal, 'utf8');
  assert.equal(cascade.productGoal.request, prompt);
  assert.doesNotMatch(contents, /fixture marker/);
  assert.ok(contents.includes('`````\nYou are the architect. Clone Notion\n````\n## Example'));
  assert.ok(contents.includes('\n`````\n'));
  writeOpenSpecFixture(cascade, output);
  assert.equal(readFileSync(proposal, 'utf8'), contents);
});

test('ripgrep file inventory preserves embedded newlines', async t => {
  if (spawnSync('rg', ['--version']).status !== 0) return t.skip('ripgrep unavailable');
  const checkout = fixture(t);
  mkdirSync(join(checkout, 'src'));
  const file = 'src/example\nname.ts';
  writeFileSync(join(checkout, file), 'export {}');
  const result = await hydratePrompt({ checkout, prompt: 'Fix example' });
  assert.deepEqual(result.context.relevantFiles, [file]);
});

test('direct prompt stdin rejects malformed UTF-8 before producing a brief', t => {
  const checkout = fixture(t);
  for (const name of ['prompt-hydrator.ts', 'emdash-hydrate-prompt.mjs']) {
    const entry = fileURLToPath(new URL('../bin/' + name, import.meta.url));
    const result = spawnSync(process.execPath, [entry, '--prompt-stdin'], {
      cwd: checkout, input: Buffer.concat([Buffer.from('private-fragment'), Buffer.from([0xf0, 0x9f])]),
      encoding: 'utf8', timeout: 12000, env: { PATH: dirname(process.execPath), HOME: checkout },
    });
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /UTF-8/i);
    assert.doesNotMatch(result.stderr, /private-fragment/);
  }
});

test('derived brief and reference labels screen credentials but retain the private request', async t => {
  const marker = 'FixtureOnlyMarker123456789';
  const checkout = fixture(t);
  for (const input of [
    'Clone sk-proj-' + marker,
    'Clone github_pat_' + marker,
    'Fix sk_live_' + marker,
    'Fix client_secret="two words ' + marker + '"',
    'Fix {"refresh_token":"' + marker + '"}',
    'Fix Authorization: Basic ' + marker,
    'Fix https://user:' + marker + '@example.org',
    'Fix https://example.org?access_token=' + marker,
    'Fix Bearer ' + marker + '==',
  ]) {
    const result = await hydratePrompt({ checkout, prompt: input });
    assert.equal(result.originalRequest, input);
    for (const derived of [result.diagnosticRequest, result.referenceProduct ?? '',
      formatHydratedBrief(result), formatHydrationExplanation(result)]) {
      assert.ok(!derived.includes(marker), 'credential exposed');
    }
  }
});

test('source URLs cannot carry encoded credential names or access parameters', async t => {
  const checkout = fixture(t);
  const now = '2026-12-01T10:00:00Z';
  for (const field of ['access_token', 'access%5Ftoken', 'client_secret', 'X-Amz-Signature', 'refreshToken']) {
    const receipt = {
      kind: 'primary-source' as const, source: 'https://example.org/doc?' + field + '=fixture',
      observedAt: now, sourceVersion: '1', relevantPaths: [], summary: 'Example', decisionImpact: 'Example',
    };
    await assert.rejects(hydratePrompt({ checkout, now, prompt: 'Research options', researchReceipts: [receipt] }),
      /provenance|source receipt URL/);
  }
});

test('CLI parse failures omit input fragments on both entrypoints', t => {
  const checkout = fixture(t);
  const marker = 'privateFixtureValue';
  const path = join(checkout, 'invalid.json');
  writeFileSync(path, '{"' + marker + '":BROKEN}');
  for (const script of ['prompt-hydrator.ts', 'emdash-hydrate-prompt.mjs']) {
    const entry = fileURLToPath(new URL('../bin/' + script, import.meta.url));
    for (const args of [['--broker-research', path], ['--format', marker], ['--' + marker]]) {
      const result = spawnSync(process.execPath, [entry, '--prompt', 'Research the web', ...args], {
        cwd: checkout, encoding: 'utf8', timeout: 12000, env: { HOME: checkout, PATH: dirname(process.execPath) },
      });
      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.ok(!result.stderr.includes(marker));
    }
  }
});

test('ordinary requests retain names, prose and addresses in local briefs', async t => {
  const prompt = 'Fix basic navigation for test@example.org with https://example.org/docs';
  const result = await hydratePrompt({ checkout: fixture(t), prompt });
  assert.equal(result.diagnosticRequest, prompt);
  assert.ok(formatHydratedBrief(result).includes(prompt));
});

test('invalid package JSON does not reveal manifest contents', async t => {
  const checkout = fixture(t);
  writeFileSync(join(checkout, 'package.json'), '{"credentialFixture":BROKEN}');
  await assert.rejects(hydratePrompt({ checkout, prompt: 'Fix manifest' }),
    { message: 'Invalid package manifest' });
});
