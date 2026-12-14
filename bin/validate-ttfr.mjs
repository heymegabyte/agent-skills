#!/usr/bin/env node
/**
 * validate-ttfr.mjs — TTFR North Star validator.
 *
 * Rule: LCP ≤ 2000ms, FCP ≤ 1200ms on cold-cache throttled 3G.
 *       Per rules/ttfr-north-star.md.
 *
 * Usage:
 *   node validate-ttfr.mjs --url=https://example.com [options]
 *
 * Flags:
 *   --url=URL           (required) Production URL to audit
 *   --breakpoint=N      Viewport width: 375|390|768|1024|1280|1920 (default: 375)
 *   --lcp=N             LCP threshold ms (default: 2000)
 *   --fcp=N             FCP threshold ms (default: 1200)
 *   --dry-run           Resolve deps only; skip Lighthouse run
 *   --ci                Machine-readable NDJSON to stdout
 *   --history=DIR       Dir for NDJSON run history (default: tools/ttfr/runs)
 *
 * Exit codes:
 *   0  All thresholds pass
 *   1  Threshold violation or regression vs prior run
 *   2  Invalid input, missing dependency, unusable measurement or internal error
 */

import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const CI = process.argv.slice(2).includes('--ci');
const validator = 'validate-ttfr';
const profile = 'devtools-3g-v1';

function emit(record) {
  if (CI) process.stdout.write(JSON.stringify(record) + '\n');
}

function out(msg) {
  if (!CI) process.stderr.write(msg + '\n');
}

function parseOptions() {
  const { values, tokens } = parseArgs({
    tokens: true,
    options: {
      url: { type: 'string' },
      breakpoint: { type: 'string', default: '375' },
      lcp: { type: 'string', default: '2000' },
      fcp: { type: 'string', default: '1200' },
      history: { type: 'string', default: join(process.cwd(), 'tools', 'ttfr', 'runs') },
      'dry-run': { type: 'boolean' },
      ci: { type: 'boolean' },
    },
  });
  const names = tokens.filter(t => t.kind === 'option').map(t => t.name);
  if (new Set(names).size !== names.length) throw Error('Duplicate option');
  if (!values.url || !URL.canParse(values.url)) throw Error('--url requires an absolute URL');
  const target = new URL(values.url);
  if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) {
    throw Error('Use an HTTP(S) URL without embedded credentials');
  }
  for (const key of ['breakpoint', 'lcp', 'fcp']) {
    if (!/^[1-9]\d*$/.test(values[key]) || !Number.isSafeInteger(Number(values[key]))) {
      throw Error('--' + key + ' must be a positive integer');
    }
  }
  if (!values.history.trim()) throw Error('Missing history directory');
  const breakpoint = Number(values.breakpoint);
  if (![375, 390, 768, 1024, 1280, 1920].includes(breakpoint)) throw Error('Unsupported breakpoint');
  return { url: target.href, breakpoint, lcp: Number(values.lcp), fcp: Number(values.fcp),
    history: values.history, dry: values['dry-run'] };
}

async function requireDeps() {
  const [chrome, { default: lighthouse }] = await Promise.all([import('chrome-launcher'), import('lighthouse')])
    .catch(e => { throw Error('Install lighthouse and chrome-launcher to run this audit. ' + e.code); });
  if (typeof chrome.launch !== 'function' || typeof lighthouse !== 'function') {
    throw Error('Unsupported chrome-launcher or Lighthouse exports');
  }
  return { chrome, lighthouse };
}

function settingsFor(width) {
  const mobile = width <= 390;
  return {
    onlyAudits: ['first-contentful-paint', 'largest-contentful-paint', 'cumulative-layout-shift', 'speed-index'],
    formFactor: mobile ? 'mobile' : 'desktop',
    emulatedUserAgent: true,
    screenEmulation: { mobile, width, height: mobile ? 812 : 900, deviceScaleFactor: mobile ? 2 : 1, disabled: false },
    disableStorageReset: false,
    throttlingMethod: 'devtools',
    throttling: { requestLatencyMs: 100, downloadThroughputKbps: 1536, uploadThroughputKbps: 750, cpuSlowdownMultiplier: 6 },
  };
}

async function measure({ url, breakpoint }, { chrome, lighthouse }) {
  const browser = await chrome.launch({ chromeFlags: ['--headless'] });
  try {
    const result = await lighthouse(url, { port: browser.port, output: 'json', logLevel: 'error' },
      { extends: 'lighthouse:default', settings: settingsFor(breakpoint) });
    const report = result?.lhr;
    if (!report || report.runtimeError || report.requestedUrl !== url || !report.lighthouseVersion) {
      throw Error('Missing, failed or mismatched Lighthouse report');
    }
    const expected = settingsFor(breakpoint);
    const actual = report.configSettings;
    for (const key of ['formFactor', 'disableStorageReset', 'throttlingMethod']) {
      if (actual?.[key] !== expected[key]) throw Error('Unexpected Lighthouse setting ' + key);
    }
    for (const key of ['screenEmulation', 'throttling']) {
      for (const [field, value] of Object.entries(expected[key])) {
        if (actual[key]?.[field] !== value) throw Error('Unexpected Lighthouse setting ' + key + '.' + field);
      }
    }
    return report;
  } finally {
    await browser.kill();
  }
}

function valid(value) {
  return Number.isFinite(value) && value >= 0;
}

function extractMetrics(report) {
  function paint(id) {
    const a = report.audits?.[id];
    if (!valid(a?.numericValue) || a.numericUnit !== 'millisecond' || a.scoreDisplayMode !== 'numeric' || a.errorMessage) {
      throw Error('Invalid Lighthouse measurement for ' + id);
    }
    return a.numericValue;
  }
  const optional = value => valid(value) ? value : null;
  return {
    lcp: paint('largest-contentful-paint'),
    fcp: paint('first-contentful-paint'),
    cls: optional(report.audits['cumulative-layout-shift']?.numericValue),
    tti: optional(report.audits.interactive?.numericValue),
    score: optional(report.categories?.performance?.score),
  };
}

function loadPriorRun(dir, context) {
  let latest = null;
  for (const file of readdirSync(dir, { withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith('.ndjson')) continue;
    for (const line of readFileSync(join(dir, file.name), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      let record;
      try { record = JSON.parse(line); } catch { continue; }
      if (record?.status !== 'pass' || !Object.entries(context).every(([k, v]) => record[k] === v)) continue;
      if (!valid(record.metrics?.lcp) || !valid(record.metrics?.fcp)) continue;
      const time = Date.parse(record.ts);
      if (Number.isFinite(time) && time <= Date.now() && (!latest || time > Date.parse(latest.ts))) latest = record;
    }
  }
  return latest;
}

function checkThresholds(metrics, limits, prior) {
  return ['lcp', 'fcp'].map(key => {
    const value = metrics[key];
    const limit = limits[key];
    const previous = prior?.metrics[key] ?? null;
    const regression = previous !== null && value > previous * 1.05;
    return { name: key.toUpperCase(), value, limit, prior: previous, regression,
      status: value > limit ? 'fail' : regression ? 'regression' : 'pass' };
  });
}

async function main() {
  const options = parseOptions();
  const { url, breakpoint, history } = options;
  const deps = await requireDeps();
  if (options.dry) {
    out('Dependencies loaded. No audit performed.');
    emit({ validator, url, breakpoint, status: 'dry-run', ts: new Date().toISOString() });
    return;
  }
  out('Auditing ' + url + ' at ' + breakpoint + 'px with cold-cache DevTools throttling');
  const report = await measure(options, deps);
  const context = { validator, url, breakpoint, profile, lighthouseVersion: report.lighthouseVersion };
  const metrics = extractMetrics(report);
  mkdirSync(history, { recursive: true });
  const checks = checkThresholds(metrics, options, loadPriorRun(history, context));
  const status = checks.some(c => c.status === 'fail') ? 'fail'
    : checks.some(c => c.status === 'regression') ? 'regression' : 'pass';
  const ts = new Date().toISOString();
  const record = { ...context, metrics, checks, status, ts };
  const path = join(history, ts.replace(/[:.]/g, '-') + '-' + randomUUID() + '.ndjson');
  writeFileSync(path, JSON.stringify(record) + '\n', { flag: 'wx' });
  emit(record);
  for (const c of checks) {
    out(`${c.name} ${c.value}ms (limit ${c.limit}ms, prior ${c.prior ?? 'n/a'}) ${c.status}`);
    if (c.status !== 'pass') emit({ validator, status: c.status, metric: c.name, value: c.value, limit: c.limit, url, ts });
  }
  out(`CLS ${metrics.cls ?? 'n/a'} · ${status} · saved ${path}`);
  if (status !== 'pass') process.exitCode = 1;
}

main().catch(error => {
  emit({ validator, status: 'error', message: error.message, ts: new Date().toISOString() });
  process.stderr.write('[error] ' + error.message + '\n');
  process.exitCode = 2;
});
