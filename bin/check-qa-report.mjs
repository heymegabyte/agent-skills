#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { visit } from 'jsonc-parser';
import { readPng } from '../15-site-generation/_visual-evidence.mjs';
import { isRecordedInstant, validateSchemaInstance } from './lib/schema-instance.mjs';

const schema = JSON.parse(readFileSync(new URL('../schemas/qa-report.schema.json', import.meta.url)));
const heights = new Map([[375, 667], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1920, 1080]]);
const floors = { performance: 0.9, accessibility: 0.95, 'best-practices': 0.95, seo: 0.95 };

function requireEvidence(ok, message) {
  if (!ok) throw new Error(message);
}

function json(path) {
  const source = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path));
  const data = JSON.parse(source);
  const stack = [];
  visit(source, {
    onObjectBegin() { stack.push(new Set()); },
    onObjectEnd() { stack.pop(); },
    onObjectProperty(key) {
      requireEvidence(!stack.at(-1).has(key), 'Duplicate JSON field ' + key);
      stack.at(-1).add(key);
    },
  });
  return data;
}

function checked(path, contract) {
  const data = json(path);
  const errors = validateSchemaInstance(contract, data);
  requireEvidence(!errors.length, path + ' ' + errors.slice(0, 4).join(', '));
  return data;
}

function key(page) {
  return JSON.stringify([page.path, page.state]);
}

function hasVisibleDetail({ data }) {
  let first;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const pixel = data.readUInt32BE(i);
    if (first === undefined) first = pixel;
    else if (pixel !== first) return true;
  }
  return false;
}

function check(reportFile, scopeFile) {
  const report = checked(reportFile, schema);
  const scope = checked(scopeFile, { $defs: schema.$defs, ...schema.$defs.scope });
  const root = dirname(realpathSync(reportFile));
  const origin = new URL(scope.url);
  requireEvidence(['http:', 'https:'].includes(origin.protocol) && origin.href === origin.origin + '/', 'Expected site origin');
  requireEvidence(report.url === scope.url && report.release === scope.release, 'Wrong site or release');
  const start = Date.parse(scope.started_at);
  const end = Date.parse(report.generated_at);
  requireEvidence(start <= end && end <= Date.now(), 'Invalid run interval');
  const expected = new Map(scope.pages.map(page => [key(page), page.reviewers]));
  requireEvidence(expected.size === scope.pages.length, 'Repeated scope entry');
  const seen = new Set();
  const failures = [];
  let screenshots = 0;
  let issues = 0;

  function artifact(record) {
    const path = realpathSync(resolve(root, record.path));
    const rel = relative(root, path);
    requireEvidence(!isAbsolute(record.path) && !isAbsolute(rel) && rel.split(sep)[0] !== '..', 'Outside report directory');
    const stat = statSync(path);
    const identity = stat.dev + ':' + stat.ino;
    requireEvidence(stat.isFile() && stat.size <= 32 * 1024 * 1024 && !seen.has(identity), 'Invalid or reused ' + record.path);
    seen.add(identity);
    const hash = createHash('sha256').update(readFileSync(path)).digest('hex');
    requireEvidence(hash === record.sha256, 'Digest mismatch for ' + record.path);
    return path;
  }

  function checkTime(timestamp, label) {
    const time = Date.parse(timestamp);
    requireEvidence(typeof timestamp === 'string' && isRecordedInstant(timestamp) &&
      time >= start && time <= end, 'Outside run interval ' + label);
  }

  for (const page of report.pages) {
    const id = key(page);
    const reviewers = expected.get(id);
    requireEvidence(reviewers && expected.delete(id), 'Unexpected or duplicate page ' + id);
    const url = new URL(page.path, origin);
    requireEvidence(page.path.startsWith('/') && url.href === origin.origin + page.path, 'Noncanonical route ' + id);
    const names = new Set(reviewers.map(name => name.trim().toLowerCase()));
    requireEvidence(names.size === reviewers.length, 'Duplicate reviewer identity ' + id);
    const lhr = json(artifact(page.lighthouse));
    requireEvidence(lhr.gatherMode === 'navigation' && typeof lhr.lighthouseVersion === 'string' &&
      lhr.lighthouseVersion.trim() && !lhr.runtimeError && lhr.requestedUrl === url.href &&
      lhr.finalDisplayedUrl === url.href, 'Wrong or failed Lighthouse run ' + id);
    checkTime(lhr.fetchTime, id);
    for (const [category, minimum] of Object.entries(floors)) {
      const score = lhr.categories?.[category]?.score;
      requireEvidence(Number.isFinite(score) && score >= 0 && score <= 1, 'Invalid Lighthouse score ' + category);
      if (score < minimum) failures.push(id + ' Lighthouse ' + category);
    }

    const remaining = new Set(heights.keys());
    for (const result of page.results) {
      const width = result.breakpoint;
      const label = id + ' ' + width;
      requireEvidence(remaining.delete(width), 'Duplicate or unsupported width ' + label);
      for (const type of ['viewport', 'full_page']) {
        const image = readPng(artifact(result[type]));
        const height = heights.get(width);
        requireEvidence(image.width === width && (type === 'viewport' ? image.height === height : image.height >= height),
          'Wrong ' + type + ' dimensions ' + label);
        requireEvidence(hasVisibleDetail(image), 'Empty or uniform capture ' + label);
        screenshots++;
      }
      const axe = json(artifact(result.axe));
      requireEvidence(axe.testEngine?.name === 'axe-core' && typeof axe.testEngine.version === 'string' &&
        axe.testEngine.version.trim() && axe.url === url.href &&
        Array.isArray(axe.passes) && axe.passes.length && Array.isArray(axe.violations) &&
        Array.isArray(axe.incomplete) && axe.passes.every(rule => typeof rule?.id === 'string' && rule.id.trim()), 'Invalid axe report ' + label);
      checkTime(axe.timestamp, label);
      if (axe.violations.length || axe.incomplete.length) failures.push(label + ' axe findings');
      if (!result.interaction_passed || !result.manual_accessibility_passed) failures.push(label + ' browser checks');
      const pending = new Set(reviewers);
      for (const review of result.reviews) {
        requireEvidence(pending.delete(review.reviewer), 'Unexpected or repeated reviewer ' + label);
        requireEvidence(review.viewport_sha256 === result.viewport.sha256 &&
          review.full_page_sha256 === result.full_page.sha256, 'Review capture mismatch ' + label);
        if (review.score < 9) failures.push(label + ' score below 9 by ' + review.reviewer);
      }
      requireEvidence(!pending.size, 'Missing reviewer ' + label);
      issues += result.issues.length;
      if (result.issues.length) failures.push(label + ' unresolved issues');
    }
    requireEvidence(!remaining.size, 'Incomplete widths ' + id);
  }
  requireEvidence(!expected.size, 'Missing route or state ' + [...expected.keys()].join(', '));
  return { status: failures.length ? 'fail' : 'pass', release: report.release,
    surfaces: report.pages.length, screenshots, issues, failures };
}

try {
  requireEvidence(process.argv.length === 4, 'Usage: node bin/check-qa-report.mjs REPORT.json SCOPE.json');
  const result = check(...process.argv.slice(2));
  console.log(JSON.stringify(result));
  if (result.status !== 'pass') process.exitCode = 1;
} catch (error) {
  console.log(JSON.stringify({ status: 'invalid', error: error.message }));
  process.exitCode = 2;
}
