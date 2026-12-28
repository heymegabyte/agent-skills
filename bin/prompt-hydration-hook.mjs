#!/usr/bin/env node
/**
 * Unified UserPromptSubmit hook adapter:
 * 1. Runs the portable Hyper-Saturated Prompt Hydrator (bin/emdash-hydrate-prompt.mjs)
 *    including Product & Architecture Gap Audit (Settings, Plugin Catalogs, @theme.tools),
 *    Context only. It never claims that research, deliberation, OpenSpec compilation, or execution ran.
 * 2. Runs the Skill Router (bin/skill-router.py) to attach top-matched skills.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateMaintenanceAdmission } from './maintenance-recursion.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let input;
try {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let raw = '';
  for await (const chunk of process.stdin) raw += decoder.decode(chunk, { stream: true });
  input = JSON.parse(raw + decoder.decode());
} catch {
  process.stderr.write('Prompt hydration rejected invalid hook JSON.\n');
  process.exit(1);
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
if (!record(input) || (input.cwd !== undefined && (typeof input.cwd !== 'string' || !input.cwd.trim())) ||
    (input.maintenance != null && !record(input.maintenance)) ||
    (input.prompt !== undefined && typeof input.prompt !== 'string')) {
  process.stderr.write('Prompt hydration requires a valid hook request.\n');
  process.exit(1);
}

const prompt = input.prompt ?? (typeof input.user_prompt === 'string' ? input.user_prompt : '');
const cwd = input.cwd ?? process.cwd();
if (!prompt.trim()) {
  process.stderr.write('Prompt hydration requires a non-empty prompt.\n');
  process.exit(1);
}

const admission = evaluateMaintenanceAdmission(input.maintenance ?? {}, process.env.MAINTENANCE_TRIGGER_IDENTITY || '');
if (!admission.admitted && admission.reason === 'equivalent-trigger-covered') {
  process.stdout.write(`${JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: `Prompt Hydration suppressed an equivalent recursive maintenance invocation. Claude is the native-hook surface; no engineering execution was performed.`,
    },
  })}\n`);
  process.exit(0);
}
if (!admission.admitted && admission.reason === 'invalid-maintenance') {
  process.stderr.write('Prompt hydration rejected invalid maintenance metadata.\n');
  process.exit(1);
}
if (!admission.admitted && admission.reason === 'recursion-depth-exceeded') {
  process.stderr.write('Prompt hydration rejected excessive maintenance recursion depth.\n');
  process.exit(1);
}

// Commands and child diagnostics may contain request data. Keep both out of hook errors.
const childOptions = { encoding: 'utf8', input: prompt, stdio: 'pipe' };
let stage = 'hydration';
try {
  const shouldCascade = /\b(clone|build|create|make|launch|feature|implement|add|expand|upgrade|saturate|architect|security|auth|payment|billing|migration|integration|deploy)\b/i.test(prompt)
    || (/\b(fix|bug|focused|narrow|prototype)\b/i.test(prompt) && /\b(architecture|security|auth|payment|billing|migration|integration|tenant|provider|deploy)\b/i.test(prompt));
  const hydratedContext = execFileSync(process.execPath, [
    join(root, 'bin', 'emdash-hydrate-prompt.mjs'),
    '--prompt-stdin',
    '--checkout', cwd,
    '--format', 'brief',
    ...(shouldCascade ? ['--cascade'] : []),
  ], {
    ...childOptions,
    timeout: 12_000,
    maxBuffer: 2_000_000,
    env: { ...process.env, NODE_NO_WARNINGS: '1', PROMPT_HYDRATION_ACTIVE: '1' },
  });

  let routerSection = '';
  const routerScript = existsSync(join(root, 'bin', 'skill-router.py'))
    ? join(root, 'bin', 'skill-router.py')
    : join(process.env.HOME || '', '.claude', 'bin', 'skill-router.py');
  if (existsSync(routerScript)) {
    stage = 'skill routing';
    const routerRaw = execFileSync('python3', [routerScript, 'route', '--prompt-stdin', '--cwd', cwd, '--pass', 'initial', '--offline'], {
      ...childOptions,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      timeout: 5_000,
      maxBuffer: 1_000_000,
    });
    const parsed = JSON.parse(routerRaw);
    const routed = Array.isArray(parsed.selected) ? parsed.selected : [];
    const byId = new Map(routed.map(entry => [entry.id, entry]));
    const selected = Array.isArray(parsed.shortlist)
      ? parsed.shortlist.slice(0, 15).map(id => byId.get(id)).filter(Boolean)
      : [
          ...routed.filter(({ reason }) => reason === 'trigger-match'),
          ...routed.filter(({ reason }) => reason !== 'trigger-match'),
        ].slice(0, 15);
    if (selected.length > 0) {
      routerSection = `\n## Skill router — top matches for this prompt\n(Token use: ${Number(parsed.total_tokens || 0).toLocaleString()} / ${Number(parsed.budget || 0).toLocaleString()} budget)\n\n${selected.map((entry) => `- \`${entry.id}\` — ${entry.reason}`).join('\n')}\n`;
    }
    if (Array.isArray(parsed.deferred_references) && Array.isArray(parsed.dropped_for_budget)) {
      const dropped = new Set(parsed.dropped_for_budget);
      const deferred = [...new Set(parsed.deferred_references)].filter(id =>
        typeof id === 'string' && /^(?:(?:rules|skills)\/)?[a-z0-9][a-z0-9-]{0,127}$/.test(id) &&
        dropped.has(id) && !byId.has(id)
      ).slice(0, 3);
      if (deferred.length) {
        routerSection += '\nDeferred for budget. Read on demand if needed — ' +
          deferred.map(id => '`' + id + '`').join(', ') + '\n';
      }
    }
  }

  process.stdout.write(`${JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: `${hydratedContext}${routerSection}\n## Hydration entry support\nClaude UserPromptSubmit is the native prompt hook. Codex, Gemini, OpenCode, Paperclip, OpenClaw, coordinator, and worker entrypoints use bin/prompt-hydration-entry.mjs as an explicit wrapper and must not claim native interception.\n\n## Mandatory execution contract\nLoad rules/evidence-gated-autonomous-orchestration.md. For governed execution, use the trusted host handoff in config/prompt-hydration-entrypoints.json or the coordinator CLI in control-plane/RUNTIME.md. This hook hydrated and routed context only; it did not perform research, conference, OpenSpec compilation, swarm execution, integration, or verification. A planning manifest or compiled command is not execution evidence.\n`,
    },
  })}\n`);
} catch {
  process.stderr.write(`Prompt ${stage} failed. Check the local installation and retry.\n`);
  process.exitCode = 1;
}
