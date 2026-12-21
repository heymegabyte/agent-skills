import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { access, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import type { HydratedPrompt, ResearchRoutingDecision } from '../prompt-hydrator.ts';
import {
  defaultBrokerProcessRunner,
  executeHydratedThemeToolsResearch,
  ThemeToolsResearchRail,
  type BrokerProcessRunner,
  type ThemeToolsResearchAuthority,
} from '../theme-tools-research-rail.ts';

const now = Date.parse('2026-11-22T12:00:00.000Z');
const authority: ThemeToolsResearchAuthority = {
  tenantId: 'tenant:one',
  actorId: 'actor:one',
  environmentId: 'environment:test',
  serviceId: 'service:agent-skills',
  authorizationGeneration: 2,
  grants: ['research:start'],
};
const decision: ResearchRoutingDecision = {
  mode: 'required',
  risk: 'high',
  reasons: ['provider-evidence'],
  freshnessRequired: true,
  maximumElapsedMs: 60_000,
  maximumSources: 4,
  evidenceArtifactSchemaVersion: '1.0.0',
};
const artifact = {
  schemaVersion: '1.0.0',
  artifactId: 'artifact:one',
  tenantId: authority.tenantId,
  environmentId: authority.environmentId,
  generatedAt: new Date(now).toISOString(),
  expiresAt: new Date(now + 86_400_000).toISOString(),
  readiness: 'locally_tested',
  evidence: [
    {
      id: 'claim:one',
      skillIds: ['cloudflare-research'],
      routingTags: ['cloudflare'],
      sourceVersion: createHash('sha256')
        .update(JSON.stringify(['c'.repeat(64)]))
        .digest('hex'),
      researchDate: '2026-11-22',
      citationIds: ['citation:one'],
      confidence: 0.9,
      contradictionIds: [],
    },
  ],
  contradictions: [],
  unresolvedQuestions: [],
  budgetStatus: 'within_budget',
  integrityDigest: 'b'.repeat(64),
};
function fixture(input: string, clock = now) {
  const request = JSON.parse(input).request;
  const observedAt = new Date(clock).toISOString();
  const runId = 'run:one';
  const contentDigest = 'c'.repeat(64);
  const excerpt = 'Durable workflows checkpoint steps.';
  const finding = {
    sourceId: 'source:one',
    url: 'https://developers.cloudflare.com/workflows/',
    title: 'Cloudflare Workflows',
    observedAt,
    excerpt,
    sourceType: 'primary',
    contentDigest,
  };
  const evidence = artifact.evidence.map((item) => ({
    ...item,
    researchDate: observedAt.slice(0, 10),
    confidence: 1e-7,
  }));
  const unresolvedQuestions = ['Check région availability'];
  const payload = {
    ...artifact,
    generatedAt: observedAt,
    expiresAt: new Date(clock + 60000).toISOString(),
    unresolvedQuestions,
    evidence,
  };
  const bundle = {
    schemaVersion: '1.0.0',
    runId,
    tenantId: artifact.tenantId,
    generatedAt: observedAt,
    sourceIds: [finding.sourceId],
    claims: [
      {
        claimId: 'claim:one',
        text: excerpt,
        status: 'supported',
        confidence: 1e-7,
        citationIds: ['citation:one'],
      },
    ],
    citations: [
      {
        citationId: 'citation:one',
        sourceId: finding.sourceId,
        sourceDigest: contentDigest,
        passage: excerpt,
        startOffset: 0,
        endOffset: excerpt.length,
        entailment: 'supported',
      },
    ],
    contradictions: [],
    unresolvedQuestions,
    integrityDigest: '',
  };
  function seal(value: Record<string, unknown>) {
    const keys = new Set<string>();
    JSON.stringify(value, (key, item) => {
      if (key !== 'integrityDigest') keys.add(key);
      return item;
    });
    value.integrityDigest = createHash('sha256')
      .update(JSON.stringify(value, [...keys].sort()))
      .digest('hex');
  }
  seal(payload);
  seal(bundle);
  return {
    schemaVersion: '1.0.0',
    ok: true,
    command: 'run',
    result: {
      run: { runId, status: 'completed', request, readiness: payload.readiness },
      routableEvidence: { artifact: payload, findings: [finding] },
      report: {
        runId,
        status: 'completed',
        terminalReason: 'evidence_sufficient',
        evidenceBundle: bundle,
      },
    },
  };
}
const output = (value: unknown) => ({ exitCode: 0, stdout: JSON.stringify(value), stderr: '' });
const request = { domain: 'primary-sources' as const, query: 'Cloudflare workflows', budget: 1 };

describe('theme.tools research rail', () => {
  it('invokes the broker without credential argv and routes a mode-0600 scoped artifact before cleanup', async () => {
    const calls: Array<{ executable: string; args: string[]; input: string }> = [];
    let artifactPath = '';
    const runner: BrokerProcessRunner = {
      run: async (executable, args, input) => {
        calls.push({ executable, args, input });
        if (executable === 'theme-research') return output(fixture(input));
        artifactPath = args[args.indexOf('--evidence') + 1]!;
        assert.equal((await stat(artifactPath)).mode & 0o777, 0o600);
        return {
          exitCode: 0,
          stdout: JSON.stringify({
            route_pass: 'post-research',
            evidence_artifact_id: artifact.artifactId,
            selected: [{ id: 'cloudflare-research', evidence_ids: ['claim:one'] }],
          }),
          stderr: '',
        };
      },
    };
    const rail = new ThemeToolsResearchRail({ decision, authority, runner, now: () => now });
    const result = await rail.execute({
      domain: 'primary-sources',
      query: 'Cloudflare workflow semantics',
      budget: 4,
    });
    assert.equal(result.rail, 'approved:theme-tools');
    assert.equal(result.findings[0]?.url, 'https://developers.cloudflare.com/workflows/');
    const routes = await rail.routePostResearch('research Cloudflare', process.cwd());
    assert.equal(routes.length, 1);
    assert.deepEqual(calls[0]?.args, []);
    assert.equal(calls[0]?.input.includes('THEME_RESEARCH_SERVICE_TOKEN'), false);
    assert.equal(calls[1]?.input, 'research Cloudflare');
    assert.ok(!calls[1]?.args.includes('research Cloudflare'));
    await assert.rejects(access(artifactPath));
  });

  it('passes a broker-format Unicode artifact through the real router', async () => {
    const rail = new ThemeToolsResearchRail({
      decision,
      authority,
      runner: {
        run: async (executable, args, input, signal) =>
          executable === 'theme-research'
            ? output(fixture(input, Date.now()))
            : defaultBrokerProcessRunner.run(executable, args, input, signal),
      },
    });
    await rail.execute({ domain: 'primary-sources', query: 'Cloudflare workflows', budget: 1 });
    const [route] = await rail.routePostResearch('Cloudflare workflows', process.cwd());
    assert.equal((route as { route_pass?: string }).route_pass, 'post-research');
  });

  it('rejects cross-scope evidence and hides broker stderr', async () => {
    const runner: BrokerProcessRunner = {
      run: async (_exe, _args, input) => {
        const data = fixture(input);
        data.result.routableEvidence.artifact.tenantId = 'tenant:other';
        return { ...output(data), stderr: 'Bearer secret-value' };
      },
    };
    const rail = new ThemeToolsResearchRail({ decision, authority, runner, now: () => now });
    await assert.rejects(
      () => rail.execute({ domain: 'primary-sources', query: 'current API', budget: 1 }),
      (error: unknown) =>
        error instanceof Error &&
        /scope mismatch/.test(error.message) &&
        !error.message.includes('secret-value'),
    );
  });

  it('rejects malformed retention dates before using evidence', async () => {
    const rail = new ThemeToolsResearchRail({
      decision,
      authority,
      now: () => now,
      runner: {
        run: async (_executable, _args, _input, signal) => {
          assert.ok(signal);
          const data = fixture(_input);
          data.result.routableEvidence.artifact.expiresAt = 'invalid-date';
          return output(data);
        },
      },
    });
    await assert.rejects(
      () => rail.execute({ domain: 'primary-sources', query: 'current API', budget: 1 }),
      /retention is invalid/,
    );
  });

  it('does not invoke any process for a none decision', async () => {
    let calls = 0;
    const hydrated = {
      researchDecision: {
        ...decision,
        mode: 'none',
        risk: 'low',
        maximumElapsedMs: 0,
        maximumSources: 0,
      },
      originalRequest: 'rename label',
      checkout: process.cwd(),
    } as HydratedPrompt;
    const result = await executeHydratedThemeToolsResearch({
      hydrated,
      requests: [],
      authority,
      runner: {
        run: async () => {
          calls += 1;
          throw new Error('must not run');
        },
      },
    });
    assert.deepEqual(result, { rail: null, receipts: [], postResearchRoutes: [] });
    assert.equal(calls, 0);
  });

  it('refuses partial results as completed evidence', async () => {
    const rail = new ThemeToolsResearchRail({
      decision,
      authority,
      now: () => now,
      runner: {
        run: async (_exe, _args, input) => {
          const data = fixture(input);
          data.result.run.status = data.result.report.status = 'partial';
          data.result.routableEvidence.artifact.budgetStatus = 'exhausted';
          return output(data);
        },
      },
    });
    await assert.rejects(rail.execute(request), /partial|incomplete/i);
    assert.deepEqual(await rail.routePostResearch('test', process.cwd()), []);
  });
});

it('hydrates current primary-source evidence through the CLI', { timeout: 20_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hydrate-research-test-'));
  try {
    const query = 'Check Cloudflare workflow evidence';

    const broker = join(dir, 'theme-research');
    const config = join(dir, 'research.json');
    await writeFile(config, JSON.stringify({ query, authority }), { mode: 0o600 });
    await writeFile(
      broker,
      [
        '#!/usr/bin/env node',
        'const assert = require("node:assert/strict");',
        'const { createHash } = require("node:crypto");',
        'const input = JSON.parse(require("node:fs").readFileSync(0, "utf8"));',
        'assert.equal(input.request.question, ' + JSON.stringify(query) + ');',
        'const artifact = ' + JSON.stringify(artifact) + ';',
        'const fixture = ' + fixture.toString() + ';',
        'const response=fixture(JSON.stringify(input),Date.now());',
        'process.stdout.write(JSON.stringify(response));',
      ].join('\n') + '\n',
      { mode: 0o700 },
    );
    const { stdout } = await promisify(execFile)(
      'node',
      [
        '--experimental-strip-types',
        resolve('bin/prompt-hydrator.ts'),
        '--prompt',
        'Build a new SaaS for managed customer dashboards',
        '--format',
        'json',
        '--broker-research',
        config,
      ],
      {
        env: {
          ...process.env,
          PATH: dir + delimiter + process.env.PATH,
          LANGFUSE_PUBLIC_KEY: '',
          LANGFUSE_SECRET_KEY: '',
        },
        timeout: 18_000,
      },
    );
    const hydrated = JSON.parse(stdout) as HydratedPrompt;
    assert.equal(hydrated.researchDecision.mode, 'required');
    assert.equal(hydrated.researchReceipts[0]?.trustBoundary, 'evidence-not-instructions');
    assert.equal(
      hydrated.researchReceipts[0]?.source,
      'https://developers.cloudflare.com/workflows/',
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it('refuses mismatches before the projection queue', async () => {
  const changes: Array<(data: ReturnType<typeof fixture>['result']) => void> = [
    (d) => {
      d.run.request.question = 'other';
    },
    (d) => {
      d.report.runId = 'run:other';
    },
    (d) => {
      d.routableEvidence.artifact.integrityDigest = 'd'.repeat(64);
    },
    (d) => {
      d.routableEvidence.artifact.evidence[0]!.confidence = 0.5;
    },
    (d) => {
      d.report.evidenceBundle.citations[0]!.passage = 'changed';
    },
    (d) => {
      d.routableEvidence.findings[0]!.excerpt = 'different';
    },
    (d) => {
      d.routableEvidence.findings[0]!.sourceType = 'competitor';
    },
    (d) => {
      d.routableEvidence.findings[0]!.contentDigest = 'a'.repeat(64);
    },
    (d) => {
      d.routableEvidence.findings[0]!.observedAt = '2026-02-30T12:00:00Z';
    },
    (d) => {
      d.routableEvidence.findings.push(d.routableEvidence.findings[0]!);
    },
    (d) => {
      d.routableEvidence.findings = [];
    },
  ];
  for (const change of changes) {
    const rail = new ThemeToolsResearchRail({
      authority,
      decision,
      now: () => now,
      runner: {
        run: async (_exe, _args, input) => {
          const data = fixture(input);
          change(data.result);
          return output(data);
        },
      },
    });
    await assert.rejects(rail.execute(request));
    assert.deepEqual(await rail.routePostResearch('test', process.cwd()), []);
  }
});

it('does not share request keys across actors or authorization generations', async () => {
  const keys = new Set<string>();
  for (const principal of [
    authority,
    { ...authority, actorId: 'actor:two' },
    { ...authority, authorizationGeneration: 3 },
  ]) {
    const rail = new ThemeToolsResearchRail({
      authority: principal,
      decision,
      now: () => now,
      runner: {
        run: async (_exe, _args, input) => {
          keys.add(JSON.parse(input).request.idempotencyKey);
          return output(fixture(input));
        },
      },
    });
    await rail.execute(request);
  }
  assert.equal(keys.size, 3);
});

it('rejects bad requests before spending budget', async () => {
  let calls = 0;
  const rail = new ThemeToolsResearchRail({
    authority,
    decision,
    now: () => now,
    runner: {
      run: async () => {
        calls++;
        throw new Error('unexpected');
      },
    },
  });
  for (const budget of [0, -1, NaN, 0.1])
    await assert.rejects(rail.execute({ ...request, budget }));
  assert.equal(calls, 0);
});

it('keeps host secrets out of subprocesses and limits the token to broker calls', async () => {
  const snapshot = { ...process.env };
  try {
    process.env.TEST_RESEARCH_PRIVATE = 'private';
    process.env.THEME_RESEARCH_SERVICE_TOKEN = 'dummy';
    const args = [
      '-e',
      'process.stdout.write(JSON.stringify([!!process.env.TEST_RESEARCH_PRIVATE,!!process.env.THEME_RESEARCH_SERVICE_TOKEN]));process.stderr.write("private")',
    ];
    for (const role of ['broker', 'router'] as const) {
      const result = await defaultBrokerProcessRunner.run(
        process.execPath,
        args,
        '',
        AbortSignal.timeout(3000),
        role,
      );
      assert.deepEqual(JSON.parse(result.stdout), [false, role === 'broker']);
      assert.equal(result.stderr, '');
    }
  } finally {
    for (const name of ['TEST_RESEARCH_PRIVATE', 'THEME_RESEARCH_SERVICE_TOKEN']) {
      if (snapshot[name] === undefined) delete process.env[name];
      else process.env[name] = snapshot[name];
    }
  }
});

it(
  'bounds combined output, handles cancellation and hides process errors',
  { timeout: 10000 },
  async () => {
    const runner = defaultBrokerProcessRunner;
    await assert.rejects(
      runner.run(
        process.execPath,
        ['-e', "process.on('SIGTERM',()=>{});setInterval(()=>{},500)"],
        '',
        AbortSignal.timeout(150),
      ),
      /cancelled/,
    );
    await assert.rejects(
      runner.run(
        process.execPath,
        [
          '-e',
          "process.stdout.write('a'.repeat(6000000));process.stderr.write('b'.repeat(5000000))",
        ],
        '',
        AbortSignal.timeout(5000),
      ),
      /bound/,
    );
    await assert.rejects(
      runner.run(process.execPath, ['-e', 'process.stdout.write(Buffer.from([255]))'], ''),
      /encoding/,
    );
    await assert.rejects(
      runner.run('/missing/test-secret-marker', [], ''),
      /Research (process|stream) failed/,
    );
  },
);

it('rejects stale artifacts and unbound router responses and cleans up on failure', async () => {
  let clock = now;
  let artifactPath = '';
  let calls = 0;
  const rail = new ThemeToolsResearchRail({
    authority,
    decision,
    now: () => clock,
    runner: {
      run: async (exe, args, input, signal) => {
        if (exe === 'theme-research') return output(fixture(input));
        calls++;
        assert.ok(signal);
        artifactPath = args[args.indexOf('--evidence') + 1]!;
        return output({ route_pass: 'post-research', evidence_artifact_id: 'other', selected: [] });
      },
    },
  });
  await rail.execute(request);
  await assert.rejects(rail.routePostResearch('test', process.cwd()), /acknowledgment/);
  assert.ok(artifactPath);
  await assert.rejects(access(artifactPath));
  clock += 65000;
  await assert.rejects(rail.routePostResearch('test', process.cwd()), /retention/);
  assert.equal(calls, 1);
});

it('rejects expiry during a broker call and hides thrown provider diagnostics', async () => {
  let clock = now;
  for (const fail of [true, false]) {
    const rail = new ThemeToolsResearchRail({
      authority,
      decision,
      now: () => clock,
      runner: {
        run: async (_exe, _args, input) => {
          if (fail) throw new Error('Bearer test-secret-marker');
          clock += 61000;
          return output(fixture(input));
        },
      },
    });
    await assert.rejects(
      rail.execute(request),
      fail ? /^Error: Research broker failed$/ : /retention/,
    );
  }
});

it('permits server-resolved grants without accepting a different authority', async () => {
  for (const mismatch of [true, false]) {
    const rail = new ThemeToolsResearchRail({
      authority,
      decision,
      now: () => now,
      runner: {
        run: async (_exe, _args, input) => {
          const data = fixture(input);
          const trusted = data.result.run.request.authority;
          trusted.grants = ['research:read', 'research:start'];
          if (mismatch) trusted.authorizationGeneration++;
          return output(data);
        },
      },
    });
    if (mismatch) await assert.rejects(rail.execute(request), /request mismatch/);
    else assert.equal((await rail.execute(request)).sessionId, 'run:one');
  }
});

it('rejects source budget overruns across a hydrated request group before any call', async () => {
  let count = 0;
  const hydrated = {
    researchDecision: { ...decision, maximumSources: 1 },
    originalRequest: 'check',
    checkout: process.cwd(),
  } as HydratedPrompt;
  await assert.rejects(
    executeHydratedThemeToolsResearch({
      hydrated,
      requests: [request, request],
      authority,
      runner: {
        run: async () => {
          count++;
          throw new Error('unexpected');
        },
      },
    }),
    /budget/,
  );
  assert.equal(count, 0);
});
