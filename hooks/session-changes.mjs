// SessionStart receives plain text. Only emit bounded, structured fields.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function inventory(command, args, key, timeout) {
  const result = spawnSync(command, args, {
    stdio: ['ignore', 'pipe', 'ignore'],
    encoding: 'utf8',
    env: { ...process.env, OPENSPEC_TELEMETRY: '0' },
    timeout,
    killSignal: 'SIGKILL',
    maxBuffer: 2 * 1024 * 1024,
  });
  if (result.error?.code === 'ETIMEDOUT') return 'timeout';
  if (result.error || result.status !== 0) return;
  try {
    const rows = JSON.parse(result.stdout)?.[key];
    if (Array.isArray(rows)) return rows;
  } catch {
    // Never forward unstructured CLI output into agent context.
  }
}

function identifier(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_][a-zA-Z0-9_.@:/-]{0,127}$/.test(value);
}

function change(row) {
  const { name, completedTasks: done, totalTasks: total } = row ?? {};
  if (!identifier(name) || !Number.isSafeInteger(done) || !Number.isSafeInteger(total) ||
      done < 0 || done > total) return;
  return { text: name + '\t' + (total ? done + '/' + total : 'no tasks'), priority: done < total };
}

function claim(row) {
  if (!identifier(row?.changeId) || !identifier(row.owner) || row.state !== 'active') return;
  return { text: [row.changeId, row.owner, row.state].join('\t'), priority: false };
}

function report(rows, format, label, empty) {
  if (rows === 'timeout') return console.log(label + ' listing unavailable (timed out).');
  if (!rows) return console.log(label + ' listing unavailable.');
  if (!rows.length) return console.log(empty);
  const valid = rows.map(format).filter(Boolean);
  // Keep CLI order within groups, including recently completed changes.
  const ordered = [...valid.filter(row => row.priority), ...valid.filter(row => !row.priority)];
  let remaining = 3800;
  let displayed = 0;
  for (const { text } of ordered) {
    if (displayed >= 39 || text.length + 1 > remaining) break;
    console.log(text);
    remaining -= text.length + 1;
    displayed++;
  }
  const omitted = rows.length - displayed;
  if (omitted) console.log(omitted + ' omitted (' + (rows.length - valid.length) + ' invalid or unsupported).');
}

console.log('\nActive OpenSpec changes (this repo):');
report(inventory('openspec', ['list', '--json'], 'changes', 5000), change, 'Change', 'No active changes.');
const ownership = fileURLToPath(new URL('../bin/change-ownership.mjs', import.meta.url));
console.log('\nClaimed changes (change-id / owner / state):');
report(inventory(process.execPath, [ownership, 'list', '--json'], 'owned', 2000), claim, 'Ownership', 'No owned changes.');
