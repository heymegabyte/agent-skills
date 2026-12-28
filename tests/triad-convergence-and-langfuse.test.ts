import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, it } from 'node:test';
import { LangfuseSafeClient } from '../bin/lib/langfuse-safe.ts';
import {
  buildPaperclipIssuePayload,
  validateOpenSpecChange,
} from '../bin/openspec-paperclip-sync.ts';

describe('LangfuseSafeClient — Always-On with Graceful Timeout & Circuit Breaker', () => {
  it('delivers trace when Langfuse responds 200 within timeout', async (t) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-ok-'));
    t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
    const client = new LangfuseSafeClient({
      baseUrl: 'https://langfuse.example.com',
      publicKey: 'pk-lf-test',
      secretKey: 'sk-lf-test',
      timeoutMs: 500,
      spoolFilePath: path.join(tmpDir, 'traces.jsonl'),
      fetchImpl: async () => new Response(JSON.stringify({ status: 'ok' }), { status: 200 }),
    });

    const res = await client.traceSafe({
      id: 'trace-1',
      name: 'test-generation',
      model: 'deepseek-v4-pro',
    });

    assert.equal(res.delivered, true);
    assert.equal(res.spooled, false);
    assert.equal(res.circuitOpen, false);
    assert.equal(client.getCircuitState().totalDelivered, 1);
  });

  it('fails open, spools locally, and trips circuit breaker after 3 consecutive transport failures', async (t) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-fail-'));
    t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
    const spoolDir = path.join(tmpDir, 'spool');
    const spoolFile = path.join(spoolDir, 'traces.jsonl');
    let networkCalls = 0;

    const client = new LangfuseSafeClient({
      baseUrl: 'https://langfuse.example.com',
      publicKey: 'pk-lf-test',
      secretKey: 'sk-lf-test',
      timeoutMs: 100,
      failureThreshold: 3,
      cooldownMs: 60_000,
      spoolFilePath: spoolFile,
      fetchImpl: async () => {
        networkCalls += 1;
        throw new Error('The operation was aborted due to timeout');
      },
    });

    const r1 = await client.traceSafe({ id: 't1', name: 'call-1' });
    const r2 = await client.traceSafe({ id: 't2', name: 'call-2' });
    const r3 = await client.traceSafe({ id: 't3', name: 'call-3' });
    assert.equal(r1.delivered, false);
    assert.equal(r2.delivered, false);
    assert.equal(r3.delivered, false);
    assert.equal(r3.circuitOpen, true);
    assert.equal(networkCalls, 3);

    // 4th call should short-circuit immediately without hitting fetchImpl
    const r4 = await client.traceSafe({ id: 't4', name: 'call-4' });
    assert.equal(r4.circuitOpen, true);
    assert.equal(r4.spooled, true);
    assert.equal(networkCalls, 3);

    const spooledLines = fs.readFileSync(spoolFile, 'utf8').trim().split('\n');
    assert.deepEqual(spooledLines.map(line => JSON.parse(line).event.id), ['t1', 't2', 't3', 't4']);
    const opened = client.getCircuitState().openedAtEpochMs;
    assert.ok(opened !== null);
    assert.equal(client.isCircuitOpen(opened + 59_999), true);
    assert.equal(client.isCircuitOpen(opened + 60_000), false);
    assert.equal(client.getCircuitState().consecutiveFailures, 0);
    if (process.platform !== 'win32') {
      assert.equal(fs.statSync(spoolDir).mode & 0o077, 0);
      assert.equal(fs.statSync(spoolFile).mode & 0o077, 0);
    }
  });

  it('bounds a transport that ignores cancellation and forwards the deadline signal', { timeout: 3000 }, async (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-deadline-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const deadline = t.mock.method(AbortSignal, 'timeout');
    const signals: (AbortSignal | undefined | null)[] = [];
    const client = new LangfuseSafeClient({
      baseUrl: 'https://langfuse.example.com',
      publicKey: 'pk-fixture',
      secretKey: 'sk-fixture',
      timeoutMs: 10,
      spoolFilePath: path.join(root, 'queue.jsonl'),
      fetchImpl: async (_, init) => {
        signals.push(init?.signal);
        return new Promise<Response>(() => {});
      },
    });
    const result = await client.traceSafe({ id: 'deadline', name: 'pending' });
    assert.equal(result.delivered, false);
    assert.equal(result.spooled, true);
    assert.equal(deadline.mock.callCount(), 1);
    assert.deepEqual(deadline.mock.calls[0].arguments, [10]);
    assert.equal(signals.length, 1);
    assert.ok(signals[0] instanceof AbortSignal);
    assert.equal(signals[0], deadline.mock.calls[0].result);
  });

  it('sends stable OTLP identities to Cloud and retains rejected spans', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-otlp-'));
    try {
      const spoolFile = path.join(tmpDir, 'traces.jsonl');
      const bodies: unknown[] = [];
      const client = new LangfuseSafeClient({
        baseUrl: 'https://us.cloud.langfuse.com',
        publicKey: 'pk-lf-test',
        secretKey: 'sk-lf-test',
        spoolFilePath: spoolFile,
        fetchImpl: async (url, options) => {
          assert.equal(url, 'https://us.cloud.langfuse.com/api/public/otel/v1/traces');
          assert.equal(new Headers(options?.headers).get('x-langfuse-ingestion-version'), '4');
          bodies.push(JSON.parse(String(options?.body)));
          return Response.json(bodies.length === 1 ? { partialSuccess: { rejectedSpans: '1' } } : {});
        },
      });
      const result = await client.traceSafe({ id: 'trace-1', name: 'queued' });
      assert.equal(result.delivered, false);
      assert.equal(result.spooled, true);
      assert.deepEqual(await client.replaySpool(), { replayed: 1, remaining: 0 });
      assert.equal(bodies.length, 2);
      assert.deepEqual(bodies[0], bodies[1]);
      assert.equal(fs.readFileSync(spoolFile, 'utf8'), '');
    } finally {
      fs.rmSync(tmpDir, { recursive: true });
    }
  });

  it('keeps default Cloud queues specific to the endpoint and project key', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-project-'));
    const previous = process.env.LANGFUSE_SPOOL_DIR;
    process.env.LANGFUSE_SPOOL_DIR = tmpDir;
    try {
      const baseUrl = 'https://us.cloud.langfuse.com';
      const event = { id: 'trace-1', name: 'queued' };
      let unexpectedCalls = 0;
      const unexpectedFetch = async () => {
        unexpectedCalls++;
        throw new Error('Unexpected queue transport');
      };
      const unbound = new LangfuseSafeClient({ baseUrl, publicKey: '', secretKey: '', fetchImpl: unexpectedFetch });
      assert.equal((await unbound.traceSafe(event)).spooled, true);
      const project = new LangfuseSafeClient({
        baseUrl, publicKey: 'pk-project-one', secretKey: 'sk-project-one',
        fetchImpl: async () => new Response(null, { status: 503 }),
      });
      assert.equal((await project.traceSafe(event)).spooled, true);
      for (const config of [
        { baseUrl, publicKey: 'pk-project-two' },
        { baseUrl: 'https://cloud.langfuse.com', publicKey: 'pk-project-one' },
      ]) {
        const client = new LangfuseSafeClient({
          ...config, secretKey: 'sk-test',
          fetchImpl: unexpectedFetch,
        });
        assert.deepEqual(await client.replaySpool(), { replayed: 0, remaining: 0 });
      }
      assert.equal(fs.readdirSync(tmpDir).length, 2);
      assert.deepEqual(await unbound.replaySpool(), { replayed: 0, remaining: 1 });
      assert.equal(unexpectedCalls, 0);
    } finally {
      if (previous === undefined) delete process.env.LANGFUSE_SPOOL_DIR;
      else process.env.LANGFUSE_SPOOL_DIR = previous;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('keeps Cloud writes arriving during replay and prevents overlapping claims', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-concurrent-'));
    const previous = process.env.LANGFUSE_SPOOL_DIR;
    process.env.LANGFUSE_SPOOL_DIR = tmpDir;
    try {
      const config = {
        baseUrl: 'https://us.cloud.langfuse.com', publicKey: 'pk-lf-test', secretKey: 'sk-lf-test',
      };
      const producer = new LangfuseSafeClient({
        ...config, fetchImpl: async () => new Response(null, { status: 503 }),
      });
      assert.equal((await producer.traceSafe({ id: 'first', name: 'first' })).spooled, true);

      const entered = Promise.withResolvers<void>();
      const release = Promise.withResolvers<void>();
      const sent: string[] = [];
      const drainer = new LangfuseSafeClient({
        ...config, fetchImpl: async (_, init) => {
          sent.push(JSON.parse(String(init?.body)).resourceSpans[0].scopeSpans[0].spans[0].name);
          entered.resolve();
          await release.promise;
          return Response.json({});
        },
      });
      const drain = drainer.replaySpool();
      try {
        await Promise.race([entered.promise, drain.then(() => assert.fail('drain ended before dispatch'))]);
        let duplicateCalls = 0;
        const competing = new LangfuseSafeClient({
          ...config, fetchImpl: async () => {
            duplicateCalls++;
            return Response.json({});
          },
        });
        assert.deepEqual(await competing.replaySpool(), { replayed: 0, remaining: 1 });
        assert.equal(duplicateCalls, 0);
        assert.equal((await producer.traceSafe({ id: 'late', name: 'late' })).spooled, true);
      } finally {
        release.resolve();
        await drain;
      }
      assert.deepEqual(await drain, { replayed: 1, remaining: 1 });
      assert.deepEqual(await drainer.replaySpool(), { replayed: 1, remaining: 0 });
      assert.deepEqual(sent, ['first', 'late']);
    } finally {
      if (previous === undefined) delete process.env.LANGFUSE_SPOOL_DIR;
      else process.env.LANGFUSE_SPOOL_DIR = previous;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('removes a legacy trace only after its exact HTTP 207 acknowledgement', async (t) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-rejected-'));
    t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
    const spoolFile = path.join(tmpDir, 'traces.jsonl');
    const replies = [
      { successes: [], errors: [{ id: 'trace-1', status: 400 }] },
      { successes: [{ id: 'unrelated', status: 201 }], errors: [] },
      { successes: [{ id: 'trace-1', status: 201 }], errors: [] },
    ];
    const client = new LangfuseSafeClient({
      baseUrl: 'https://langfuse.example.com',
      publicKey: 'pk-lf-test',
      secretKey: 'sk-lf-test',
      spoolFilePath: spoolFile,
      fetchImpl: async () => Response.json(replies.shift(), { status: 207 }),
    });
    const result = await client.traceSafe({ id: 'trace-1', name: 'queued' });
    assert.equal(result.delivered, false);
    assert.equal(result.spooled, true);
    assert.equal(result.status, 207);
    const queued = fs.readFileSync(spoolFile, 'utf8');
    assert.equal(JSON.parse(queued).event.id, 'trace-1');
    assert.deepEqual(await client.replaySpool(), { replayed: 0, remaining: 1 });
    assert.equal(fs.readFileSync(spoolFile, 'utf8'), queued);
    assert.deepEqual(await client.replaySpool(), { replayed: 1, remaining: 0 });
    assert.equal(fs.readFileSync(spoolFile, 'utf8'), '');
    assert.equal(replies.length, 0);
    assert.equal(client.getCircuitState().consecutiveFailures, 0);
  });

  it('leaves the replay queue byte-for-byte intact without Cloud credentials', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-test-replay-'));
    try {
      const spoolFile = path.join(tmpDir, 'traces.jsonl');
      const queued = '{"event":{"id":"trace-1","name":"queued"}}\npartial';
      fs.writeFileSync(spoolFile, queued, { mode: 0o600 });
      let calls = 0;
      const client = new LangfuseSafeClient({
        baseUrl: 'https://us.cloud.langfuse.com',
        publicKey: '',
        secretKey: '',
        spoolFilePath: spoolFile,
        fetchImpl: async () => { calls++; return Response.json({}); },
      });

      assert.deepEqual(await client.replaySpool(), { replayed: 0, remaining: 2 });
      assert.equal(fs.readFileSync(spoolFile, 'utf8'), queued);
      assert.equal(client.getCircuitState().totalSpooled, 0);
      assert.equal(calls, 0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true });
    }
  });

  it('falls back to the cached prompt only for its original name', async () => {
    const urls: string[] = [];
    const client = new LangfuseSafeClient({
      baseUrl: 'https://langfuse.example.com',
      publicKey: 'pk-lf-test',
      secretKey: 'sk-lf-test',
      timeoutMs: 100,
      fetchImpl: async (url) => {
        urls.push(String(url));
        if (urls.length === 1) return Response.json({ prompt: 'cached' });
        throw new Error('ECONNREFUSED');
      },
    });

    assert.equal(await client.getPromptWithFallback('architect/system', 'fallback'), 'cached');
    assert.equal(await client.getPromptWithFallback('architect/system', 'fallback'), 'cached');
    assert.equal(await client.getPromptWithFallback('other', 'fallback'), 'fallback');
    const base = 'https://langfuse.example.com/api/public/v2/prompts/';
    assert.deepEqual(urls, [base + 'architect%2Fsystem', base + 'architect%2Fsystem', base + 'other']);
    assert.equal(client.getCircuitState().totalFallbackHits, 2);
  });
});

describe('OpenSpec Frontier Architect Validator & Paperclip Payload Builder', () => {
  it('validates all frontier labels and rejects forbidden proposal and design declarations', (t) => {
    const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-test-'));
    t.after(() => fs.rmSync(tmpRepo, { recursive: true, force: true }));
    const validChangeDir = path.join(tmpRepo, 'openspec', 'changes', 'valid-change');
    fs.mkdirSync(validChangeDir, { recursive: true });
    fs.writeFileSync(
      path.join(validChangeDir, 'proposal.md'),
      '# Proposal: Converge UI Widgets\n\n> **Architect:** claude\n',
    );
    fs.writeFileSync(
      path.join(validChangeDir, 'design.md'),
      '# Design\n\n> **Architect:** claude\nDetails here.\n',
    );
    fs.writeFileSync(
      path.join(validChangeDir, 'tasks.md'),
      '# Tasks\n\n- [x] 1.1 Done task\n- [ ] 1.2 Remaining task\n',
    );

    const validRes = validateOpenSpecChange(tmpRepo, 'valid-change', 'theme.tools');
    assert.equal(validRes.valid, true);
    assert.equal(validRes.completedTasks, 1);
    assert.equal(validRes.totalTasks, 2);

    const payload = buildPaperclipIssuePayload(validRes);
    assert.ok(payload.title.includes('[openspec:theme.tools:valid-change]'));
    assert.equal(payload.status, 'todo');
    assert.ok(
      payload.description.includes(
        'https://github.com/heymegabyte/theme.tools/blob/main/openspec/changes/valid-change/proposal.md',
      ),
    );

    for (const architect of ['claude-code', 'codex', 'antigravity', 'gemini']) {
      for (const artifact of ['proposal.md', 'design.md']) {
        fs.writeFileSync(path.join(validChangeDir, artifact), '# Change\n\n> **Architect:** ' + architect + '\n');
      }
      const result = validateOpenSpecChange(tmpRepo, 'valid-change', 'theme.tools');
      assert.equal(result.valid, true, architect);
      assert.equal(result.architect, architect);
    }
    fs.writeFileSync(path.join(validChangeDir, 'design.md'), '# Design\n\n> **Architect:** DeepSeek\n');
    const rejected = validateOpenSpecChange(tmpRepo, 'valid-change', 'theme.tools');
    assert.equal(rejected.valid, false);
    assert.ok(rejected.errors.some(message => message.includes('DeepSeek')));

    // Now test forbidden opencode architect
    const invalidChangeDir = path.join(tmpRepo, 'openspec', 'changes', 'opencode-change');
    fs.mkdirSync(invalidChangeDir, { recursive: true });
    fs.writeFileSync(
      path.join(invalidChangeDir, 'proposal.md'),
      '# Proposal: Bad Spec\n\n> **Architect:** opencode\n',
    );
    fs.writeFileSync(path.join(invalidChangeDir, 'design.md'), '# Design\n');
    fs.writeFileSync(path.join(invalidChangeDir, 'tasks.md'), '- [ ] 1.1 Task\n');

    const invalidRes = validateOpenSpecChange(tmpRepo, 'opencode-change', 'theme.tools');
    assert.equal(invalidRes.valid, false);
    assert.ok(invalidRes.errors.some((e) => e.includes('NEVER opencode')));
  });

  it('registers all 28 default @theme.tools libraries in platform-stack.json, theme-tools-canonical-components.md, and CONVENTIONS.md', () => {
    const repoRoot = path.resolve(import.meta.dirname, '..');
    const stackJson = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'reference', 'platform-stack.json'), 'utf8'),
    );
    const canonicalRule = fs.readFileSync(
      path.join(repoRoot, 'rules', 'theme-tools-canonical-components.md'),
      'utf8',
    );
    const conventionsMd = fs.readFileSync(path.join(repoRoot, 'CONVENTIONS.md'), 'utf8');

    const { coreWorkspace, absorbedSaasEngines, foundationalUtilities } =
      stackJson.defaultThemeToolsLibraries;
    assert.equal(coreWorkspace.length, 5);
    assert.equal(absorbedSaasEngines.length, 15);
    assert.equal(foundationalUtilities.length, 8);

    const all28 = [...coreWorkspace, ...absorbedSaasEngines, ...foundationalUtilities];
    assert.equal(new Set(all28).size, 28);
    const packages = (text: string) => new Set(text.match(/@theme\.tools\/[a-z0-9._-]+/gi));
    const ruleNames = packages(canonicalRule);
    const conventionNames = packages(conventionsMd);

    for (const pkg of all28) {
      assert.ok(
        ruleNames.has(pkg),
        `Missing ${pkg} in rules/theme-tools-canonical-components.md`,
      );
      assert.ok(conventionNames.has(pkg), `Missing ${pkg} in CONVENTIONS.md`);
    }

    for (const forbiddenVendorPkg of [
      '@theme.tools/activepieces',
      '@theme.tools/nango',
      '@theme.tools/postiz',
    ]) {
      assert.equal(all28.includes(forbiddenVendorPkg), false);
      assert.equal(ruleNames.has(forbiddenVendorPkg), false);
      assert.equal(conventionNames.has(forbiddenVendorPkg), false);
    }
  });
});
