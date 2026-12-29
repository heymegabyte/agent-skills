import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bodyEvidence } from './skill-health.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const program = String.raw`
import json, sys
from pathlib import Path
try:
    import tiktoken
except ImportError:
    sys.exit("Measurement requires tiktoken==0.12.0 in the active Python environment")
if tiktoken.__version__ != "0.12.0":
    sys.exit("Measurement requires tiktoken==0.12.0")
encoder = tiktoken.get_encoding("o200k_base")
def count(path):
    return len(encoder.encode_ordinary(Path(path).read_bytes().decode("utf-8")))
print(json.dumps([[count(path) for path in row] for row in json.load(sys.stdin)]))
`;

export function compareCounts(skills, counts) {
  if (!Array.isArray(counts) || counts.length !== skills.length) throw new Error('Incomplete measurements');
  const lines = ['o200k_base entry tokens', 'Skill\tSource\tFlat\tDirectory\tBudget\tResult'];
  let failed = false;
  for (const [i, skill] of skills.entries()) {
    const row = counts[i];
    if (!Array.isArray(row) || row.length !== 3 || !row.every(n => Number.isSafeInteger(n) && n > 0)) {
      throw new Error('Invalid measurement for ' + skill.dir);
    }
    const { budget, invalid } = bodyEvidence(skill.body);
    const status = invalid ? 'invalid' : budget === null ? 'missing' : BigInt(Math.max(...row)) > budget ? 'over' : 'ok';
    if (status !== 'ok') failed = true;
    lines.push([skill.dir, ...row, budget ?? '-', status].join('\t'));
  }
  lines.push('Skills measured: ' + skills.length);
  return { text: lines.join('\n'), failed };
}

export function measure(skills) {
  if (!skills.length) return compareCounts([], []);
  const settings = { cwd: root, encoding: 'utf8', timeout: 60000 };
  execFileSync(process.execPath, ['bin/gen-codex-skills.mjs', '--check'], settings);
  const paths = skills.map(({ path, flatFile, name }) => [
    path, '.agents/skills/' + flatFile, '.agents/skills/' + name + '/SKILL.md',
  ]);
  const output = execFileSync('python3', ['-I', '-B', '-c', program], {
    ...settings, input: JSON.stringify(paths),
  });
  return compareCounts(skills, JSON.parse(output));
}
