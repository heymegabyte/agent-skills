#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { isCliEntrypoint } from './cli-entrypoint.ts';

interface Score {
  id: number;
  confidence: number;
}
interface HistoricalRound {
  round: number;
  line: number;
  ideas: (Score & { line: number; end: number })[];
}
const revision = '22b63504e7804b43e2e12d3b150c659eda857882';
const digest = 'd057a3a890bff5191ff9e933d592fbb7a37eb909ed1dc6b58e062ccae5bc1c59';

function metrics(ideas: Score[]) {
  const scores = ideas.map((i) => i.confidence);
  return {
    minConfidence: Math.min(...scores),
    maxConfidence: Math.max(...scores),
    avgConfidence: Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)),
  };
}

export function history() {
  const bytes = readFileSync(new URL('./serene-history.json', import.meta.url));
  if (createHash('sha256').update(bytes).digest('hex') !== digest)
    throw Error('Historical index mismatch');
  const records: HistoricalRound[] = JSON.parse(bytes.toString('utf8'));
  return records.map((record) => ({
    ...record,
    ...metrics(record.ideas),
    revision,
    source: 'bin/serene-convergence-loop.ts',
    action: 'HISTORICAL_UNVERIFIED',
  }));
}

function exact(value: unknown, keys: string[]): asserts value is Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(value, k))
  )
    throw Error('Invalid fields');
}
function label(value: unknown) {
  if (typeof value !== 'string' || !value.trim() || value.length > 1000)
    throw Error('Missing or oversized text');
  return value.trim();
}
function points(value: unknown, cap: number) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > cap ||
    Number(value.toFixed(2)) !== value
  )
    throw Error('Invalid rubric score');
  return Math.round(value * 100);
}
export function assessRound(input: unknown) {
  exact(input, ['audit', 'ideas']);
  const audit = label(input.audit);
  const entries = input.ideas;
  if (!Array.isArray(entries) || entries.length !== 15) throw Error('Expected 15 ideas');
  const ids = new Set<number>(),
    titles = new Set<string>();
  const ideas = [];
  for (let index = 0; index < 15; index++) {
    if (!Object.hasOwn(entries, index)) throw Error('Expected 15 ideas');
    const item: unknown = entries[index];
    exact(item, ['id', 'title', 'before', 'certainty', 'prevention', 'safety', 'impact']);
    const { id } = item;
    const title = label(item.title),
      key = title.toLowerCase();
    if (
      typeof id !== 'number' ||
      !Number.isSafeInteger(id) ||
      id < 1 ||
      ids.has(id) ||
      titles.has(key)
    )
      throw Error('Invalid or duplicate idea');
    ids.add(id);
    titles.add(key);
    const total =
      points(item.certainty, 3) +
      points(item.prevention, 3) +
      points(item.safety, 2) +
      points(item.impact, 2);
    ideas.push(
      Object.freeze({
        audit,
        id,
        title,
        before: label(item.before),
        confidence: total / 100,
        eligible: total >= 800,
      }),
    );
  }
  return {
    audit,
    ideas,
    ...metrics(ideas),
    action: ideas.some((i) => i.eligible) ? 'REQUIRES_OWNER' : 'NO_QUALIFIERS',
  };
}

type Idea = ReturnType<typeof assessRound>['ideas'][number];
interface Owner {
  audit(round: number): Promise<unknown>;
  authorize(idea: Idea): Promise<boolean>;
  apply(idea: Idea): Promise<void>;
  verify(idea: Idea): Promise<{ audit: string; id: number; passed: boolean; after: string }>;
}

// Only trusted in-process owners can implement changes. CLI input supplies no callbacks.
export async function executeSereneConvergenceLoop(owner: Owner, limit: number) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw Error('Expected positive round limit');
  const seen = new Set<string>();
  const rounds = [];
  let empty = 0;
  for (let round = 1; round <= limit; round++) {
    const plan = assessRound(await owner.audit(round));
    if (seen.has(plan.audit)) throw Error('Reused audit');
    seen.add(plan.audit);
    const checked = [];
    for (const idea of plan.ideas) {
      if (!idea.eligible) continue;
      if ((await owner.authorize(idea)) !== true)
        throw Error('Missing authorization for idea ' + idea.id);
      await owner.apply(idea);
      const result = await owner.verify(idea);
      if (result?.passed !== true || result.audit !== plan.audit || result.id !== idea.id)
        throw Error('Unverified idea ' + idea.id);
      const after = label(result.after);
      if (after === idea.before) throw Error('Unverified idea ' + idea.id);
      checked.push({ id: idea.id, after });
    }
    rounds.push({
      ...plan,
      round,
      checked,
      action: checked.length ? 'OWNER_VERIFIED' : 'NO_QUALIFIERS',
    });
    empty = checked.length ? 0 : empty + 1;
    if (empty === 2) return { status: 'CONVERGED', rounds };
  }
  return { status: 'ROUND_LIMIT', rounds };
}

export function runConvergenceCli(args: string[]) {
  try {
    const { values } = parseArgs({
      args,
      options: {
        history: { type: 'boolean' },
        input: { type: 'string' },
        help: { type: 'boolean' },
      },
    });
    if (
      (args.length > 0 && Object.keys(values).length !== 1) ||
      (args.length > 1 && !(args.length === 2 && args[0] === '--input'))
    )
      throw Error('Unexpected arguments');
    if (values.help) {
      console.log('Read-only convergence report [--history | --input FILE]');
      return 0;
    }
    const report =
      values.input === undefined
        ? history()
        : assessRound(
            JSON.parse(
              new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(values.input)),
            ),
          );
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    return 0;
  } catch {
    console.error(
      'Unable to read convergence report. Check the index or use --history or --input FILE with a valid round.',
    );
    return 2;
  }
}
if (isCliEntrypoint(import.meta)) process.exitCode = runConvergenceCli(process.argv.slice(2));
