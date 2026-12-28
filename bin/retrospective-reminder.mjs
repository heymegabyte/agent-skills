// Read-only freshness advisory. A timestamp cannot certify the underlying work.
import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';
import { isCliEntrypoint } from './lib/cli-entrypoint.mjs';
import { prose } from './lib/skill-advisories.mjs';

const maxBytes = 2 * 1024 * 1024;
const maxAge = 6 * 60 * 60 * 1000;

function completion(line) {
  const record = /^(?:- (?:\*\*Retrospective marker:\*\* )?)?RETROSPECTIVE_DONE[ \t]+(.+)$/.exec(line);
  if (!record) return;
  const fields = new Map();
  for (const token of record[1].trim().split(/[ \t]+/)) {
    const pair = /^(session|turn|timestamp)=([a-zA-Z0-9_.:@-]+)$/.exec(token);
    if (!pair || fields.has(pair[1])) return;
    fields.set(pair[1], pair[2]);
  }
  const stamp = fields.get('timestamp');
  if (!stamp || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(stamp)) return;
  const time = Date.parse(stamp);
  if (Number.isFinite(time) && new Date(time).toISOString() === stamp.slice(0, -1) + '.000Z') return time;
}

export function reminder(text, now = Date.now()) {
  let latest;
  for (const line of prose(text.split(/\r?\n/))) {
    const time = completion(line);
    if (time !== undefined && time <= now && (latest === undefined || time > latest)) latest = time;
  }
  if (latest === undefined) return 'No valid retrospective timestamp. Check the ledger for verified work.';
  return now - latest > maxAge ? 'Last retrospective over six hours ago. Review any reusable lessons.' : '';
}

function readLedger(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > maxBytes) throw new Error('Invalid ledger');
    const data = Buffer.alloc(stat.size + 1);
    let length = 0;
    while (length < data.length) {
      const count = readSync(fd, data, length, data.length - length, null);
      if (!count) break;
      length += count;
    }
    if (length !== stat.size) throw new Error('Ledger changed');
    return new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, length));
  } finally {
    closeSync(fd);
  }
}

if (isCliEntrypoint(import.meta)) {
  try {
    const message = reminder(readLedger(process.argv[2]));
    if (message) console.error(message);
  } catch {
    console.error('Retrospective ledger unavailable. Check the recorded outcome manually.');
  }
}
