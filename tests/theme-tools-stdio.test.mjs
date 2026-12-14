import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'theme-stdio-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const folder = join(home, '.openclaw', 'state');
  mkdirSync(folder, { recursive: true });
  const path = join(folder, 'bitemporal-facts.json');
  async function call(name, args = {}, options = []) {
    const child = spawn(
      process.execPath,
      [...options, 'mcp-servers/paperclip-mcp-stdio-runner.mjs', 'theme-tools-mcp'],
      {
        env: { HOME: home, PATH: home },
        timeout: 8000,
      },
    );
    let out = '',
      err = '';
    child.stdout.on('data', (b) => (out += b));
    child.stderr.on('data', (b) => (err += b));
    const done = once(child, 'close');
    child.stdin.end(
      JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: name.startsWith('media_') ? name : 'theme_tools_' + name,
          arguments: args,
          _meta: {
            'io.modelcontextprotocol/protocolVersion': '2026-07-28',
            'io.modelcontextprotocol/clientCapabilities': {},
          },
        },
      }) + '\n',
    );
    assert.equal((await done)[0], 0, err);
    const reply = JSON.parse(out);
    if (reply.error) return { error: reply.error.code };
    if (reply.result.isError) return { error: reply.result.content[0].text };
    return JSON.parse(reply.result.content[0].text);
  }
  return {
    path,
    folder,
    call,
    ingest: (objectValue, validAtMs) =>
      call('bitemporal_memory_ingest', {
        subjectId: 'item',
        predicate: 'color',
        objectValue,
        validAtMs,
      }),
    query: (args) => call('bitemporal_memory_query', args),
  };
}

test('configuration snapshots never certify live state', async (t) => {
  const { call } = fixture(t);
  const catalog = await call('list_28_canonical_packages');
  assert.equal(
    new Set([
      ...catalog.tier1Core,
      ...catalog.tier2CfNativeEngines,
      ...catalog.tier3FoundationalUtilities,
    ]).size,
    28,
  );
  const telemetry = await call('8_pillar_telemetry_snapshot');
  assert.equal(telemetry.all8PillarsReady, null);
  assert.equal(telemetry.pillars.length, telemetry.totalPillars);
  assert.equal((await call('cloudflare_free_tier_manifest')).zonesEnforced, null);
  const manifest = await call('compose_thin_shell_manifest', { repoName: 'demo' });
  assert.equal(manifest.boundPackagesCount, null);
  assert.equal(manifest.cloudflareFreeTierEdge.dimensionsEnforced, null);
  for (const [name, args] of [
    ['media_video_build_voicekit_tts_request', { text: 'Hello' }],
    ['media_video_build_voicekit_podcast_request', { title: 'Review' }],
  ]) {
    const descriptor = await call(name, args);
    assert.equal(descriptor.delivered, false);
    assert.equal(descriptor.modeOfOperation, 'preview');
  }
});

test('usage is required for an estimate and cannot be negative', async (t) => {
  const { call } = fixture(t);
  const credits = (consumedUsd) => call('voicekit_credits_runway', { consumedUsd });
  assert.equal((await credits()).remainingUsd, null);
  assert.equal((await credits(-1)).error, -32602);
  assert.equal((await credits(0)).remainingUsd, 17000);
  const spent = await credits(18000);
  assert.equal(spent.remainingUsd, 0);
  assert.equal(spent.balanceVerified, false);
});

test('core thresholds and supporting measurements use distinct groups', async (t) => {
  const { call } = fixture(t);
  const rate = (args) => call('rate_core_web_vitals', args);
  assert.ok((await rate({})).error);
  assert.equal((await rate({ CLS: -0.1 })).error, -32602);
  for (const [metric, good, poor] of [
    ['LCP', 2500, 4000],
    ['CLS', 0.1, 0.25],
    ['INP', 200, 500],
    ['TTFB', 800, 1800],
    ['FCP', 1800, 3000],
  ]) {
    for (const [value, rating] of [
      [good, 'good'],
      [poor, 'needs-improvement'],
      [poor + 0.01, 'poor'],
    ]) {
      const result = await rate({ [metric]: value });
      assert.equal(result.ratings[metric].rating, rating);
      assert.equal(result.ratings[metric].core, !['FCP', 'TTFB'].includes(metric));
    }
  }
});

test('prompt fingerprint keeps whitespace and block boundaries', async (t) => {
  const { call } = fixture(t);
  const key = async (systemBlocks, toolNames = ['a', 'b']) =>
    (
      await call('ai_gateway_canonicalize_prompt', {
        modelFamily: 'fixture',
        systemBlocks,
        toolNames,
      })
    ).cacheKeySha256;
  const base = await key(['a', 'b']);
  assert.match(base, /^[a-f0-9]{64}$/);
  assert.equal(await key(['a', 'b'], ['b', 'a']), base);
  assert.notEqual(await key([' a', 'b']), base);
  assert.notEqual(await key(['ab']), base);
});

test('historical knowledge, effective boundaries and legacy rows', async (t) => {
  const { path, ingest, query } = fixture(t);
  const old = {
    factId: 'fact_5',
    subjectId: 'item',
    predicate: 'color',
    objectValue: 'blue',
    validAtMs: 5,
    ingestedAtMs: 5,
    invalidAtMs: null,
    supersededAtMs: null,
  };
  writeFileSync(path, JSON.stringify([old]));
  const { ingestedFact: next } = await ingest('green', 20);
  assert.equal(next.validAtMs, 20);
  assert.equal((await query({ asOfMs: 4 })).count, 0);
  assert.deepEqual((await query({ asOfMs: 20, knownAtMs: 10 })).facts, [old]);
  assert.equal((await query({ asOfMs: 19 })).facts[0].objectValue, 'blue');
  assert.equal((await query({ asOfMs: 20 })).facts[0].objectValue, 'green');
  assert.equal((await query({ knownAtMs: next.ingestedAtMs })).facts[0].objectValue, 'green');
  assert.equal((await query({ includeSuperseded: true })).count, 2);
  assert.equal((await query({ subjectId: 'absent' })).count, 0);
  assert.equal((await query({ predicate: 'absent' })).count, 0);
  const before = readFileSync(path);
  assert.ok((await ingest('retrograde', 10)).error);
  assert.ok((await ingest('future', Date.now() + 60000)).error);
  assert.ok((await query({ asOfMs: -1 })).error);
  assert.ok((await query({ includeSuperseded: true, asOfMs: 5 })).error);
  assert.deepEqual(readFileSync(path), before);
});

test('concurrent writes form one ordered chain', async (t) => {
  const { ingest, query, folder } = fixture(t);
  const writes = await Promise.all(Array.from({ length: 10 }, (_, i) => ingest(String(i))));
  assert.ok(writes.every((reply) => reply.ok));
  const { facts } = await query({ includeSuperseded: true });
  assert.equal(facts.length, 10);
  assert.equal(new Set(facts.map((f) => f.factId)).size, 10);
  for (const [i, fact] of facts.slice(1).entries()) {
    assert.equal(facts[i].supersededByFactId, fact.factId);
    assert.equal(facts[i].invalidAtMs, fact.validAtMs);
    assert.ok(facts[i].ingestedAtMs < fact.ingestedAtMs);
  }
  assert.equal((await query()).count, 1);
  assert.ok(!readdirSync(folder).some((p) => p.endsWith('.tmp')));
});

test('malformed data survives failed operations', async (t) => {
  const { ingest, query, path } = fixture(t);
  for (const source of ['[', '[{"other":true}]', '{}']) {
    writeFileSync(path, source);
    assert.ok((await ingest('green')).error);
    assert.ok((await query()).error);
    assert.equal(readFileSync(path, 'utf8'), source);
  }
});

test('a failed publication leaves the ledger and next writer intact', async (t) => {
  const { folder, path, call, ingest, query } = fixture(t);
  await ingest('blue');
  const before = readFileSync(path);
  const preload = join(folder, 'fault.mjs');
  writeFileSync(
    preload,
    "import fs from 'node:fs'; fs.renameSync = () => {throw Error('injected publish failure')};",
  );
  const result = await call(
    'bitemporal_memory_ingest',
    { subjectId: 'item', predicate: 'color', objectValue: 'red' },
    ['--import', preload],
  );
  assert.ok(result.error);
  assert.deepEqual(readFileSync(path), before);
  assert.ok(!readdirSync(folder).some((name) => name.endsWith('.tmp')));
  assert.equal((await ingest('green')).totalFacts, 2);
  assert.equal((await query()).facts[0].objectValue, 'green');
});
