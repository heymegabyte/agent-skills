#!/usr/bin/env node
/** Rank the canonical catalog. Use --threshold N for totals below N or --pack NAME for one pack. */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { discoverSkills } from './lib/skill-catalog.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const maxima = { descScore: 6, exampleScore: 3, linkScore: 3, budgetScore: 3, packScore: 3, metadataScore: 5 };
const maximum = Object.values(maxima).reduce((sum, score) => sum + score, 0);
const projection = String.raw`
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path('bin/lib').resolve()))
from pack_contract import pack_members
from skill_metadata import parse_skill
packs = pack_members()
def fail(message):
    raise ValueError(message)
def details(path):
    fields, _ = parse_skill(path, path.read_text(encoding='utf-8'), fail)
    actual = sorted(name for name, members in packs.items() if path.parent.name in members)
    score = 2  # discoverSkills requires name and description
    score += bool(fields.get('metadata', {}).get('version', '').strip())
    score += bool(fields.get('triggers') or fields.get('when_to_use'))
    score += bool(fields.get('paths') or fields.get('pack') in actual)
    return dict(metadataScore=score, packs=actual)
print(json.dumps([details(Path(path)) for path in sys.argv[1:]]))
`;

function bodySignals(body) {
  const prose = [];
  let fence = '';
  let examples = 0;
  for (const line of body.split(/\r?\n/)) {
    if (fence) {
      const closing = /^ {0,3}([\x60~]+)[ \t]*$/.exec(line);
      if (closing && closing[1].startsWith(fence) && [...closing[1]].every(ch => ch === fence[0])) {
        examples++;
        fence = '';
      }
      continue;
    }
    const opening = /^ {0,3}(\x60{3,}|~{3,})/.exec(line);
    if (opening) fence = opening[1];
    else prose.push(line);
  }
  const text = prose.join('\n');
  const bullets = (text.match(/^ {0,3}[-+*]\s+\S/gm) ?? []).length;
  const links = new Set([...text.matchAll(/\[\[([^\]\n]+)\]\]/g)].map(match => match[1].trim()).filter(Boolean));
  return {
    exampleScore: examples >= 3 ? 3 : examples ? 2 : bullets >= 5 ? 1 : 0,
    linkScore: links.size >= 10 ? 3 : links.size >= 5 ? 2 : links.size ? 1 : 0,
    budgetScore: /<!--\s*budget:\s*~[1-9]\d*\s*-->/.test(text) ? 3 : 0,
  };
}

export function scoreSkill({ dir, description, body, packs, metadataScore }) {
  const signals = new Set(description.match(/\b(?:Cloudflare|Workers|D1|R2|KV|Zod|Drizzle|shadcn|TanStack|Tailwind|Hono|Playwright|Vitest|React|Angular|Vite|Inngest|Resend|PostHog|Sentry|Lighthouse|axe|WCAG|CLS|LCP|INP|CWV)\b/g));
  const length = description.length >= 60 ? 3 : description.length >= 30 ? 2 : description.length >= 10 ? 1 : 0;
  const descScore = length ? length + Math.min(signals.size, 3) : 0;
  const packScore = /^\d\d-/.test(dir) ? (packs.length ? 3 : 0) : null;
  const scores = { descScore, ...bodySignals(body), packScore, metadataScore };
  const total = Object.values(scores).reduce((sum, score) => sum + (score ?? 0), 0);
  return { dir, ...scores, total, possible: maximum - (packScore === null ? maxima.packScore : 0) };
}

function main() {
  const { values } = parseArgs({ options: { threshold: { type: 'string', default: '0' }, pack: { type: 'string' } } });
  const threshold = Number(values.threshold);
  if (!/^\d+$/.test(values.threshold) || !Number.isSafeInteger(threshold)) throw new Error('Expected a nonnegative integer threshold');
  const skills = discoverSkills(root);
  const metadata = JSON.parse(execFileSync('python3', ['-B', '-c', projection, ...skills.map(skill => skill.path)],
    { cwd: root, encoding: 'utf8', timeout: 30000 }));
  const rows = skills.map((skill, i) => ({ ...skill, ...metadata[i] }))
    .filter(skill => values.pack === undefined || skill.packs.includes(values.pack))
    .map(scoreSkill).sort((a, b) => a.total - b.total || a.dir.localeCompare(b.dir));
  if (values.pack !== undefined && !rows.length) throw new Error('No skills in the requested pack');
  const visible = rows.filter(row => !threshold || row.total < threshold);
  console.log('Skill Quality Scores\nSkill\tDesc\tExmp\tLink\tBudg\tPack\tFm\tTotal');
  for (const row of visible) {
    console.log([row.dir, ...Object.keys(maxima).map(key => row[key] ?? 'N/A'), row.total + '/' + row.possible].join('\t'));
  }
  console.log('Skills scanned: ' + rows.length + ' | Shown: ' + visible.length + ' | Max possible: ' + maximum + ' (20 without packs)');
  if (!rows.length) return;
  const middle = Math.floor(rows.length / 2);
  const median = (rows[middle].total + rows[Math.floor((rows.length - 1) / 2)].total) / 2;
  const avg = rows.reduce((sum, row) => sum + row.total, 0) / rows.length;
  console.log('Avg: ' + avg.toFixed(1) + ' | Median: ' + median + ' | Max: ' + rows.at(-1).total + ' | Min: ' + rows[0].total);
  const candidates = visible.filter(row => row.total <= median && row.total < row.possible).slice(0, 5);
  for (const row of candidates) {
    const gaps = Object.keys(maxima).filter(key => row[key] !== null && row[key] < maxima[key]);
    console.log('  ' + row.dir + ' score=' + row.total + '/' + row.possible + ' review: ' + gaps.join(', '));
  }
}

if (import.meta.main) {
  try { main(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
