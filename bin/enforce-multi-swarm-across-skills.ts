#!/usr/bin/env node
/**
 * Reconcile source skills and agent profiles in one checkout.
 * Use --check for a read-only plan and --root PATH for another checkout.
 * Regenerate .agents mirrors separately with bin/gen-codex-skills.mjs.
 */
import {
  chmodSync, lstatSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isGeneratedMirror } from './lib/codex-mirror.mjs';
import { isCliEntrypoint } from './cli-entrypoint.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const SECTION_HEADING = '## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate';
const TRIAD_BULLET_MARKER = '**Reuse review**';
const LEGACY_TRIAD_BULLET_MARKER = '**End-of-Round Parallel Meaning & Preference Triad Extraction (`bin/triad-end-of-turn-sync.ts`)**';
const DELIVERY_CLOSURE_MARKER = '**Concurrent End-of-Prompt Delivery Closure**';
const AGENT_SECTION_HEADING = '## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate';

const DISPATCH_MARKER = '**DeepSeek-first parallel dispatch**';
const DISPATCH_DIRECTIVE = `- ${DISPATCH_MARKER} At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.`;

const TRIAD_BULLET =
  `- ${TRIAD_BULLET_MARKER}. Review reuse during implementation under \`control-plane/RUNTIME.md\`. Put all potentially reusable application code in \`heymegabyte/theme.tools\`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to \`install.doctor\` and agent guidance to \`agent-skills\`. Submit cited findings for same-run OpenSpec admission within authority.`;

const DELIVERY_CLOSURE_BULLET =
  `- ${DELIVERY_CLOSURE_MARKER}: Run documentation/comment reconciliation and bounded \`theme.tools\`, \`install.doctor\`, and \`agent-skills\` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to \`main\`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.`;

const WHOLE_CHANGE_DISPATCH = '- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.';

const WORKFLOW = 'rules/parallel-multi-swarm-orchestration.md';
const ARCHITECTURE = '- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.';

interface Candidate {
  path: string;
  agent: boolean;
}

interface Edit extends Candidate {
  original: string;
  next: string;
  mode: number;
}

function entries(path: string) {
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (!info) return [];
  if (!info.isDirectory()) throw new Error('Expected a source directory: ' + path);
  return readdirSync(path, { withFileTypes: true });
}

function discover(root: string): Candidate[] {
  const files: Candidate[] = [];
  function skills(parent: string) {
    for (const entry of entries(parent)) {
      // Directory aliases such as skills/operating-system have a separate canonical source.
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const path = join(parent, entry.name, 'SKILL.md');
      if (lstatSync(path, { throwIfNoEntry: false })) files.push({ path, agent: false });
    }
  }
  skills(root);
  skills(join(root, 'skills'));
  for (const area of ['.agents', 'openclaw-integration']) {
    const parent = join(root, area);
    const info = lstatSync(parent, { throwIfNoEntry: false });
    if (!info) continue;
    if (!info.isDirectory()) throw new Error('Unsafe skill parent: ' + parent);
    skills(join(parent, 'skills'));
  }
  for (const entry of entries(join(root, 'agents'))) {
    if (entry.isFile() && entry.name.endsWith('.md')) files.push({ path: join(root, 'agents', entry.name), agent: true });
  }
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

/** Recognize the top-level headings and bullets used in this catalog. */
function visibleLines(lines: string[], path: string) {
  let frontmatter = lines[0]?.replace(/^\uFEFF/, '').trimEnd() === '---';
  let comment = false;
  let fence = '';
  const visible = lines.map((raw, index) => {
    const line = index ? raw : raw.replace(/^\uFEFF/, '');
    if (frontmatter) {
      if (index && /^(?:---|\.\.\.)\s*$/.test(line)) frontmatter = false;
      return '';
    }
    if (fence) {
      const close = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/)?.[1];
      if (close?.startsWith(fence)) fence = '';
      return '';
    }
    if (comment) {
      if (line.includes('-->')) comment = false;
      return '';
    }
    const opening = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (opening) {
      fence = opening;
      return '';
    }
    if (/^ {0,3}<!--/.test(line)) {
      comment = !line.includes('-->');
      return '';
    }
    if (/^(?: {4}|\t)/.test(line)) return '';
    return line.trim().replace(/[ \t]+#+$/, '');
  });
  if (frontmatter || fence || comment) throw new Error('Unclosed Markdown block: ' + path);
  return visible;
}

function reconcile(root: string, file: Candidate, content: string): string {
  const { path, agent } = file;
  if (!agent && dirname(dirname(path)) === join(root, '.agents', 'skills')) {
    const legacy = "<!-- GENERATED by bin/gen-codex-skills.mjs from the category's SKILL.md — do not hand-edit. -->";
    if (isGeneratedMirror(content) || content.trim() === legacy) return content;
  }
  const newline = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split(newline);
  const visible = visibleLines(lines, path);
  const heading = agent ? AGENT_SECTION_HEADING : SECTION_HEADING;
  const start = visible.indexOf(heading);
  if (start !== visible.lastIndexOf(heading)) throw new Error('Duplicate policy heading: ' + path);
  const append = (block: string[]) => content + (content.endsWith(newline) ? '' : newline) +
    newline + block.join(newline) + newline;
  if (!agent && start < 0) {
    const link = relative(dirname(path), join(root, WORKFLOW)).split(sep).join('/');
    const reference = 'For material work, follow [the parallel delivery workflow](' + link + ').';
    if (visible.includes(reference)) return content;
    if (lstatSync(join(root, WORKFLOW), { throwIfNoEntry: false })?.isFile()) return append([reference]);
  }

  // Earlier versions placed some complete directives in later sections. Preserve these
  // and authored variants, but never count a mention in a paragraph or example.
  const has = (marker: string) => visible.some(line => line.startsWith('- ' + marker));
  const missing = [
    !has('**Whole-change dispatch**') && WHOLE_CHANGE_DISPATCH,
    !agent && !has('**Architecture and verification**') && ARCHITECTURE,
    !has(TRIAD_BULLET_MARKER) && !has(LEGACY_TRIAD_BULLET_MARKER) && TRIAD_BULLET,
    !has(DISPATCH_MARKER) && DISPATCH_DIRECTIVE,
    !has(DELIVERY_CLOSURE_MARKER) && DELIVERY_CLOSURE_BULLET,
  ].filter((line): line is string => typeof line === 'string');
  if (start < 0) return append([...(agent ? ['---', ''] : []), heading, '', ...missing]);
  if (!missing.length) return content;
  let end = start + 1;
  while (end < lines.length && !/^#{1,6}(?:\s|$)/.test(visible[end]!)) end++;
  while (end > start + 1 && !lines[end - 1]!.trim()) end--;
  const gap = lines[end - 1]?.startsWith('- ') ? [] : [''];
  lines.splice(end, 0, ...gap, ...missing, ...(lines[end] ? [''] : []));
  return lines.join(newline) + (lines.at(-1) ? newline : '');
}

function inspect(path: string) {
  const info = lstatSync(path);
  if (!info.isFile() || info.nlink !== 1) throw new Error('Unsafe policy target: ' + path);
  const bytes = readFileSync(path);
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  return { text, mode: info.mode & 0o777 };
}

function plan(root: string): Edit[] {
  const edits: Edit[] = [];
  for (const file of discover(root)) {
    const { text: original, mode } = inspect(file.path);
    const next = reconcile(root, file, original);
    if (next !== original) edits.push({ ...file, original, next, mode });
  }
  return edits;
}

function apply(edits: Edit[]) {
  for (const { path, mode, next, original } of edits) {
    const dir = mkdtempSync(join(dirname(path), '.policy-'));
    try {
      const staged = join(dir, 'updated');
      writeFileSync(staged, next, { flag: 'wx', mode: 0o600 });
      chmodSync(staged, mode);
      const current = inspect(path);
      if (current.text !== original || current.mode !== mode) throw new Error('Source changed: ' + path);
      renameSync(staged, path);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const agentsUpdated = edits.filter(edit => edit.agent).length;
  return { skillsUpdated: edits.length - agentsUpdated, agentsUpdated };
}

export function enforceAcrossRoot(rootDir: string) {
  return apply(plan(realpathSync(rootDir)));
}

if (isCliEntrypoint(import.meta)) {
  const args = process.argv.slice(2);
  let check = false;
  let selected: string | undefined;
  while (args.length) {
    const arg = args.shift();
    if (arg === '--check' && !check) check = true;
    else if (arg === '--root' && !selected && args[0] && !args[0].startsWith('-')) selected = args.shift();
    else {
      console.error('Usage: enforce-multi-swarm-across-skills.ts [--check] [--root PATH]');
      process.exit(2);
    }
  }
  try {
    const root = realpathSync(selected ?? REPO_ROOT);
    const edits = plan(root);
    const paths = edits.map(edit => relative(root, edit.path));
    if (check) {
      console.log(JSON.stringify({ root, paths }));
      if (paths.length) process.exitCode = 1;
    } else {
      console.log(JSON.stringify({ root, ...apply(edits) }));
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Policy update failed');
    process.exitCode = 2;
  }
}
