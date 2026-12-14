#!/usr/bin/env node
// Run from the consuming project with its own Playwright and Chromium installed.
// Usage: node scan-assets.mjs <origin> <planned-pages.json> [ready-selector]
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readPlan, runChecks } from './_public-pages.mjs';

function resource(value) {
  const url = new URL(value);
  return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin + url.pathname : url.protocol;
}

export async function inspectPage(browser, url, ready) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const errors = [], warnings = [], failed = [];
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
      if (message.type() === 'warning') warnings.push(message.text());
    });
    page.on('pageerror', error => errors.push('pageerror: ' + error.message));
    page.on('requestfailed', request => {
      failed.push((request.failure()?.errorText || 'failed') + ' ' + resource(request.url()));
    });
    page.on('response', response => {
      if (response.status() >= 400) failed.push(response.status() + ' ' + resource(response.url()));
    });
    try {
      const response = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
      if (!response || response.status() !== 200) errors.push('document: ' + (response?.status() ?? 'no response'));
      if (response?.request().redirectedFrom()) errors.push('unexpected redirect');
      if (ready) await page.locator(ready).waitFor({ state: 'visible', timeout: 15000 });
      if (page.url() !== url) errors.push('unexpected destination: ' + resource(page.url()));
    } catch (error) {
      errors.push('navigation: ' + error.message);
    }
    return { errors, warnings, failed };
  } finally {
    await context.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const ready = args.length === 3 ? args.pop() : undefined;
  if (ready !== undefined && !ready.trim()) throw Error('Expected a nonempty readiness selector');
  const plan = readPlan(args);
  const fromProject = createRequire(resolve('package.json'));
  let chromium;
  try {
    ({ chromium } = fromProject('playwright'));
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    ({ chromium } = fromProject('@playwright/test'));
  }
  const browser = await chromium.launch();
  let results;
  try {
    results = await runChecks(plan, url => inspectPage(browser, url, ready));
  } finally {
    await browser.close();
  }
  let errors = 0, warnings = 0, failed = 0;
  for (const result of results) {
    const messages = result.error ? [result.error] : result.errors;
    for (const message of messages) console.error(result.path, 'ERROR', message);
    for (const message of result.warnings ?? []) console.warn(result.path, 'WARN', message);
    for (const message of result.failed ?? []) console.error(result.path, 'FAIL', message);
    errors += messages.length;
    warnings += result.warnings?.length ?? 0;
    failed += result.failed?.length ?? 0;
  }
  console.log('Scanned ' + results.length + ' routes. Errors: ' + errors + '. Warnings: ' + warnings + '. Failed requests: ' + failed + '.');
  process.exitCode = errors || failed ? 1 : 0;
}

if (import.meta.main) main().catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
