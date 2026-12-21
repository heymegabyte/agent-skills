import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isCliEntrypoint } from '../bin/cli-entrypoint.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).scripts;

// Only exclude tests run by earlier catalog steps or dedicated environment checks.
const assignments = {
  'check:hydration': [
    'tests/evidence-gated-deliberation.test.ts',
    'tests/evidence-gated-orchestrator.test.ts',
    'tests/hydrator-contract.test.ts',
    'tests/hydrator-evidence.test.ts',
    'tests/maintenance-recursion-guards.test.ts',
    'tests/orchestration-pipeline.integration.test.ts',
    'tests/prompt-hydration-contract.red.test.ts',
    'tests/prompt-hydration-entrypoints.test.ts',
    'tests/prompt-hydration-skill-routing.test.ts',
    'tests/prompt-hydrator.test.ts',
    'tests/route-health.test.mjs',
    'tests/theme-tools-hydration-routing.test.ts',
  ],
  'check:routing-metadata': [
    'tests/design-routing.test.py',
    'tests/frontmatter-audit.test.py',
    'tests/operations-routing.test.py',
    'tests/rule-routing.test.py',
    'tests/skill-router-contract.test.py',
    'tests/skill-router-operations.test.py',
  ],
  'check:catalog': [
    'tests/doctrine-continuity.test.py',
  ],
  'check:governed-handoff': [
    'tests/governed-handoff.test.ts',
  ],
  'check:mcp-catalog': [
    'tests/mcp-builds.test.mjs',
    'tests/mcp-fleet-audit.test.mjs',
    'tests/mcp-http-results.test.mjs',
    'tests/mcp-requests.test.mjs',
    'tests/mcp-tool-surface.test.mjs',
    'tests/paperclip-roster.test.mjs',
    'tests/paperclip-stdio.test.mjs',
  ],
  'check:release-probe': [
    'tests/operational-change-delivery-trace.test.ts',
    'tests/theme-tools-release-chain.red.test.ts',
    'tests/theme-tools-release-receipt.test.ts',
  ],
  'context:verify': [
    'tests/canonical-operating-policy.test.ts',
    'tests/context-graph-hotspots.test.ts',
    'tests/context-graph-live.test.ts',
    'tests/context-graph-references.test.ts',
    'tests/context-graph.test.ts',
    'tests/context-opencode.test.mjs',
    'tests/context-worktree.test.ts',
    'tests/exact-resume.test.ts',
    'tests/opencode-deepseek-launcher.test.ts',
    'tests/rtk-opencode.test.mjs',
  ],
};

function discover() {
  return readdirSync(new URL('.', import.meta.url), { withFileTypes: true })
    .filter(entry => /\.test\.[^.]+$/.test(entry.name))
    .map(entry => {
      if (!entry.isFile()) throw new Error(`Expected a regular test file: ${entry.name}`);
      return 'tests/' + entry.name;
    });
}

export function catalogPlan(files = discover(), commands = scripts) {
  const remaining = new Set(files);
  const assigned = [];
  const steps = commands['check:catalog'].split(' && ');
  for (const prerequisite of ['check:hydration', 'check:routing-metadata']) {
    if (!steps.includes('npm run ' + prerequisite)) throw new Error('Missing catalog prerequisite ' + prerequisite);
  }
  for (const [name, paths] of Object.entries(assignments)) {
    const invoked = (commands[name] ?? '').split(' && ').flatMap(step => {
      const [program, ...args] = step.split(/\s+/);
      if (program === 'node' && args.includes('--test')) return args;
      if (program === 'python3') return args.slice(0, 1);
      return [];
    });
    for (const path of paths) {
      if (!remaining.delete(path) || !invoked.includes(path)) throw new Error(`Invalid test assignment for ${name}: ${path}`);
      assigned.push(path);
    }
  }
  const node = [], python = [];
  for (const path of [...remaining].sort()) {
    if (/\.test\.[cm]?[jt]s$/.test(path)) node.push(path);
    else if (path.endsWith('.test.py')) python.push(path);
    else throw new Error('Unhandled test file: ' + path);
  }
  if (!node.length) throw new Error('No catalog Node tests found');
  return { node, python, assigned };
}

export function runTests({ node, python }, run = spawnSync) {
  const jobs = python.map(path => ['python3', [path]]);
  jobs.push([process.execPath, ['--test', '--test-concurrency=4', ...node]]);
  for (const [command, args] of jobs) {
    const result = run(command, args, { cwd: root, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) return result.status ?? 1;
  }
  return 0;
}

if (isCliEntrypoint(import.meta.url)) {
  const plan = catalogPlan();
  console.log(`Catalog tests: ${plan.node.length} Node, ${plan.python.length} Python, ${plan.assigned.length} assigned to other steps`);
  process.exitCode = runTests(plan);
}
