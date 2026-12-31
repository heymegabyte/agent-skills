#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { join } from 'node:path';
import { homedir } from 'node:os';

// Never print or persist the rendered prompt. Compare aliases after expansion.
export function catalog(messages) {
  const blocks = messages.filter(m => m.role === 'developer')
    .flatMap(m => Array.isArray(m.content) ? m.content : [])
    .flatMap(v => [...(v.text ?? '').matchAll(/<skills_instructions>([\s\S]*?)<\/skills_instructions>/g)]);
  if (blocks.length !== 1) throw Error('Expected one skill catalog');
  const body = blocks[0][1];
  const roots = new Map([...body.matchAll(/^- `(r\d+)` = `([^`]+)`/gm)].map(m => [m[1], m[2]]));
  const entries = [];
  const rows = body.split('### Available skills\n')[1]?.trim().split('\n');
  if (!rows?.length) throw Error('Missing skill listing');
  for (const row of rows) {
    const short = /^- (\S+) \[(r\d+)\]$/.exec(row);
    const full = /^- (\S+): \(file: (.+)\)$/.exec(row);
    if (!short && !full) throw Error('Unsupported skill listing format');
    const name = (short ?? full)[1];
    const path = short ? [short[2], name.split(':').at(-1), 'SKILL.md'].join('/') : full[2];
    const expanded = path.replace(/^(r\d+)\//, (_, id) => {
      if (!roots.has(id)) throw Error('Unknown skill root');
      return roots.get(id) + '/';
    });
    entries.push(JSON.stringify([name, expanded]));
  }
  return { entries: entries.sort(), bytes: Buffer.byteLength(body) };
}

function render(args) {
  const wrapper = join(homedir(), '.agentskills/bin/with-subscription-cli.sh');
  const run = spawnSync(wrapper, ['codex', 'debug', 'prompt-input', ...args, 'Check skill visibility'], {
    timeout: 45000, maxBuffer: 8000000, encoding: 'utf8',
  });
  if (run.status !== 0) throw Error('Codex prompt rendering unavailable');
  return catalog(JSON.parse(run.stdout));
}
if (import.meta.main) {
  try {
    const reference = render(['--enable', 'compress_skill_paths', '-c', 'skills.max_context_tokens=10000']);
    const active = render([]);
    const reduced = render(['-c', 'skills.max_context_tokens=2500']);
    const control = render(['--disable', 'compress_skill_paths', '-c', 'skills.max_context_tokens=2500']);
    const same = x => isDeepStrictEqual(reference.entries, x.entries);
    const result = { visible: active.entries.length, bytes: active.bytes,
      activeMatchesReference: same(active), reducedMatchesReference: same(reduced),
      controlVisible: control.entries.length };
    console.log(JSON.stringify(result));
    if (!same(active) || !same(reduced)) process.exitCode = 1;
  } catch {
    console.error('Skill budget check unavailable. Verify Codex version, subscription launcher and listing format.');
    process.exitCode = 2;
  }
}
