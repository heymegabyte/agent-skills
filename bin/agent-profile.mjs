#!/usr/bin/env node
/**
 * agent-profile.mjs
 *
 * Recommend one of three curated agent sets. SKILL_PROFILES.md describes the
 * broader skill menus. Use an explicit type for a particular surface in a mixed repo.
 *
 * Usage: node bin/agent-profile.mjs [--project-type <type>] [path]
 * Without an override, inspect the supplied directory or the current directory.
 */

import { closeSync, constants, fstatSync, openSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const BASE_AGENTS = [
  'architect',
  'code-simplifier',
  'completeness-checker',
  'computer-use-operator',
  'content-writer',
  'cost-estimator',
  'deploy-verifier',
  'dependency-auditor',
  'incident-responder',
  'media-orchestrator',
  'meta-orchestrator',
  'migration-agent',
  'motion-choreographer',
  'performance-profiler',
  'security-reviewer',
  'seo-auditor',
  'test-writer',
  'visual-qa',
  'accessibility-auditor',
  'changelog-generator',
];

// ── Profiles ───────────────────────────────────────────────────────────────

const PROFILES = {
  saas: {
    label: 'SaaS / Web App',
    agents: BASE_AGENTS,
  },
  'marketing-site': {
    label: 'Marketing Site',
    agents: BASE_AGENTS.filter(a =>
      !['migration-agent', 'cost-estimator', 'incident-responder'].includes(a)
    ),
  },
  'library-cli': {
    label: 'Library / CLI Tool',
    agents: BASE_AGENTS.filter(a =>
      !['seo-auditor', 'visual-qa', 'deploy-verifier'].includes(a)
    ),
  },
};

const usage = 'Usage: node bin/agent-profile.mjs [--project-type <type>] [path]';
const types = Object.keys(PROFILES).join(', ');

function readArguments() {
  const { values, positionals } = parseArgs({
    options: {
      'project-type': { type: 'string', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
    allowPositionals: true,
  });
  const requested = values['project-type'] ?? [];
  if (requested.length > 1 || positionals.length > 1 || positionals[0] === '') {
    throw new Error(usage);
  }
  const [type] = requested;
  if (type !== undefined && !Object.hasOwn(PROFILES, type)) {
    throw new Error('Unknown project type. Choose one of ' + types);
  }
  return { type, help: values.help, path: positionals[0] ?? '.' };
}

function isMap(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function nonblank(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function diagnostic(value) {
  return value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ch => '\\u{' + ch.codePointAt(0).toString(16) + '}');
}

function readPackage(dir) {
  let fd;
  try {
    fd = openSync(join(dir, 'package.json'), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw new Error('Cannot open package.json as a regular file');
  }
  try {
    if (!fstatSync(fd).isFile()) throw new Error();
    const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(fd));
    const pkg = JSON.parse(text);
    if (!isMap(pkg)) throw new Error();
    for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      if (pkg[field] === undefined) continue;
      if (!isMap(pkg[field]) || !Object.values(pkg[field]).every(nonblank)) throw new Error();
    }
    if (pkg.directories !== undefined && !isMap(pkg.directories)) throw new Error();
    if (pkg.bin !== undefined && !nonblank(pkg.bin) &&
        !(isMap(pkg.bin) && Object.entries(pkg.bin).every(([key, value]) => nonblank(key) && nonblank(value)))) throw new Error();
    if (pkg.directories?.bin !== undefined && !nonblank(pkg.directories.bin)) throw new Error();
    return pkg;
  } catch {
    throw new Error('Invalid or unreadable package.json');
  } finally {
    closeSync(fd);
  }
}

function autoDetect(dir) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error('Expected an existing project directory');
  }
  const pkg = readPackage(dir);
  const hasFile = name => statSync(join(dir, name), { throwIfNoEntry: false })?.isFile();
  const hasDep = name => [pkg.dependencies, pkg.devDependencies, pkg.optionalDependencies]
    .some(group => group && Object.hasOwn(group, name));

  // A Wrangler file alone cannot distinguish a static site from an API.
  const appPackages = [
    'next', '@tanstack/react-router', '@tanstack/react-start', 'hono', 'express',
    'drizzle-orm', 'inngest', 'better-auth', '@clerk/nextjs', 'next-auth',
  ];
  if (appPackages.some(hasDep) || ['angular.json', 'next.config.js', 'next.config.mjs', 'next.config.ts'].some(hasFile)) {
    return 'saas';
  }
  const hasBin = nonblank(pkg.bin) || Object.keys(pkg.bin ?? {}).length > 0 || nonblank(pkg.directories?.bin);
  const hasVite = ['ts', 'js', 'mts', 'mjs', 'cts', 'cjs'].some(ext => hasFile('vite.config.' + ext));
  return hasBin && !hasVite ? 'library-cli' : 'marketing-site';
}

function printProfile({ label, agents }) {
  console.log();
  console.log(`Agent Profile: ${label}`);
  console.log('='.repeat(60));
  console.log();
  console.log(`${agents.length} agents recommended`);
  console.log();
  for (const agent of agents) console.log(`  ${agent}`);
  console.log();
}

function main() {
  const { type, help, path } = readArguments();
  if (help) {
    console.log(usage + '\nAvailable types: ' + types);
    return;
  }
  if (type !== undefined) {
    printProfile(PROFILES[type]);
    return;
  }
  const dir = resolve(path);
  const detected = autoDetect(dir);
  console.error(`agent-profile: auto-detected "${detected}" from ${diagnostic(dir)}`);
  printProfile(PROFILES[detected]);
}

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    console.error('agent-profile:', diagnostic(error.message));
    process.exitCode = 1;
  }
}
