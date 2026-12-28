#!/usr/bin/env node
import { readFileSync } from 'node:fs';
const files = process.argv.slice(2);
const forbidden = [/unrestricted control over all computers/i, /silence\s*=\s*approval/i, /never self-restrict/i, /full permission always/i, /only genuine pauses remain physical/i];
const failures = [];
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const pattern of forbidden) if (pattern.test(source)) failures.push(`${file}: contradictory autonomy slogan ${pattern}`);
  if (/^(CLAUDE|CODEX|GEMINI)\.md$/.test(file) && !/autonomous-mission-policy\.md/.test(source)) failures.push(`${file}: missing canonical autonomy policy reference`);
}
if (failures.length) { process.stderr.write(`${failures.join('\n')}\n`); process.exitCode = 1; }
else process.stdout.write(`autonomy-policy: PASS (${files.length} files)\n`);
