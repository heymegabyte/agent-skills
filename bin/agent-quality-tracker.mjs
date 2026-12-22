#!/usr/bin/env node
/**
 * Usage: node bin/agent-quality-tracker.mjs [--input <path>]
 * Default: /tmp/agent-run-log.ndjson (regular file owned by the current user,
 * without group or other write access).
 *
 * UTF-8 NDJSON, one run per line. Blank lines and extra fields are ignored.
 * {"agent":"test-writer","tokensIn":42000,"tokensOut":8000,"corrected":false}
 *
 * All four fields are required. Agent labels must be trimmed, printable text.
 * Labels appear in the report. Token counts
 * and their per-agent sum must be nonnegative safe integers. No partial report
 * is printed when a record fails. Model suggestions are advisory only.
 */

import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { isCliEntrypoint } from './lib/cli-entrypoint.mjs';

const INPUT_DEFAULT = '/tmp/agent-run-log.ndjson';

class InputError extends Error {}

function inputPath() {
  try {
    const { values } = parseArgs({ options: { input: { type: 'string', multiple: true } } });
    if (!values.input) return INPUT_DEFAULT;
    if (values.input.length === 1 && values.input[0].trim()) return values.input[0];
  } catch {
    // Parser errors can contain private arguments.
  }
  throw new InputError('usage: agent-quality-tracker [--input <path>]');
}

function accumulate(agents, line, number) {
  if (!line.trim()) return;
  let row;
  try {
    row = JSON.parse(line);
  } catch {
    throw new InputError(`invalid JSON on line ${number}`);
  }

  const { agent, tokensIn, tokensOut, corrected } = row ?? {};
  if (typeof agent !== 'string' || !agent.trim() || agent !== agent.trim()
    || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(agent)
    || !Number.isSafeInteger(tokensIn) || tokensIn < 0
    || !Number.isSafeInteger(tokensOut) || tokensOut < 0
    || typeof corrected !== 'boolean') {
    throw new InputError(`invalid run on line ${number}`);
  }

  const data = agents.get(agent) ?? { count: 0, tokens: 0, corrections: 0 };
  const tokens = data.tokens + tokensIn + tokensOut;
  if (!Number.isSafeInteger(tokens)) throw new InputError(`token total overflow on line ${number}`);
  data.tokens = tokens;
  data.count++;
  if (corrected) data.corrections++;
  agents.set(agent, data);
}

async function readTotals(path) {
  const shared = path === INPUT_DEFAULT;
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK | (shared ? constants.O_NOFOLLOW : 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || (shared && process.getuid && (stat.uid !== process.getuid() || (stat.mode & 0o022)))) {
      throw new InputError('expected a trusted regular input file');
    }
    const agents = new Map();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const parts = [];
    let number = 0;
    function consume(tail) {
      number++;
      const bytes = parts.length ? Buffer.concat([...parts, tail]) : tail;
      parts.length = 0;
      let line;
      try {
        line = decoder.decode(bytes);
      } catch {
        throw new InputError(`invalid UTF-8 on line ${number}`);
      }
      accumulate(agents, line, number);
    }
    for await (const chunk of file.createReadStream({ autoClose: false })) {
      let start = 0;
      for (let end = chunk.indexOf(10); end !== -1; end = chunk.indexOf(10, start)) {
        consume(chunk.subarray(start, end));
        start = end + 1;
      }
      if (start < chunk.length) parts.push(chunk.subarray(start));
    }
    if (parts.length) consume(Buffer.alloc(0));
    if (!agents.size) throw new InputError('empty input');
    return agents;
  } finally {
    await file.close();
  }
}

function summarize([agent, { count, tokens, corrections }]) {
  const avgTokens = Math.round(tokens / count);
  const correctionRate = corrections / count;
  let recommended = 'sonnet';
  let reasoning = 'Stable pattern — keep at sonnet';
  if (correctionRate > 0.25) {
    recommended = 'opus';
    reasoning = `High correction rate (${(correctionRate * 100).toFixed(0)}%) — upgrade to opus`;
  } else if (correctionRate < 0.05 && avgTokens < 20000) {
    recommended = 'haiku';
    reasoning = 'Low corrections + low token count — can downgrade to haiku';
  }
  return { agent, count, avgTokens, corrections, correctionRate, recommended, reasoning };
}

function printReport(agents) {
  const report = Array.from(agents, summarize).sort((a, b) => b.count - a.count);
  const column = (value, width) => String(value).padEnd(width - 1) + ' ';
  const row = (name, runs, tokens, rate, model, reason) =>
    column(name, 24) + column(runs, 6) + column(tokens, 10) + column(rate, 8) + column(model, 18) + reason;
  console.log();
  console.log('Agent Quality Report');
  console.log('='.repeat(72));
  console.log();
  console.log(row('Agent', 'Runs', 'AvgTok', 'Corr%', 'Rec. Model', 'Reasoning'));
  console.log('-'.repeat(72));
  let totalRuns = 0;
  let totalCorrections = 0;
  for (const r of report) {
    console.log(row(r.agent, r.count, r.avgTokens, (r.correctionRate * 100).toFixed(1) + '%', r.recommended, r.reasoning));
    totalRuns += r.count;
    totalCorrections += r.corrections;
  }
  console.log();
  const overallRate = (totalCorrections / totalRuns * 100).toFixed(1);
  console.log(`Total runs: ${totalRuns}  |  Overall correction rate: ${overallRate}%`);
  console.log();
  for (const [model, label] of [['opus', 'Upgrade targets'], ['haiku', 'Downgrade candidates']]) {
    const names = report.filter(r => r.recommended === model).map(r => r.agent);
    if (names.length) console.log(`${label}: ${names.join(', ')}`);
  }
  console.log();
}

if (isCliEntrypoint(import.meta)) {
  try {
    printReport(await readTotals(inputPath()));
  } catch (error) {
    console.error('agent-quality-tracker: ' + (error instanceof InputError ? error.message : 'cannot read input'));
    process.exitCode = 1;
  }
}
