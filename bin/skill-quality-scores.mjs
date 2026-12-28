#!/usr/bin/env node
/** Rank the canonical catalog. Use --threshold N for totals below N or --pack NAME for one pack. */
import { bodyEvidence, inventory, options } from './lib/skill-health.mjs';

const maxima = { descScore: 6, exampleScore: 3, linkScore: 3, budgetScore: 3, packScore: 3, metadataScore: 5 };
const maximum = Object.values(maxima).reduce((sum, score) => sum + score, 0);
function bodySignals(body) {
  const { text, examples, budget } = bodyEvidence(body);
  const bullets = (text.match(/^ {0,3}[-+*]\s+\S/gm) ?? []).length;
  const links = new Set([...text.matchAll(/\[\[([^\]\n]+)\]\]/g)].map(match => match[1].trim()).filter(Boolean));
  return {
    exampleScore: examples >= 3 ? 3 : examples ? 2 : bullets >= 5 ? 1 : 0,
    linkScore: links.size >= 10 ? 3 : links.size >= 5 ? 2 : links.size ? 1 : 0,
    budgetScore: budget === null ? 0 : 3,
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
  const values = options({ threshold: { type: 'string', default: '0' } });
  const threshold = Number(values.threshold);
  if (!/^\d+$/.test(values.threshold) || !Number.isSafeInteger(threshold)) throw new Error('Expected a nonnegative integer threshold');
  const rows = inventory(values.pack).skills
    .map(scoreSkill).sort((a, b) => a.total - b.total || a.dir.localeCompare(b.dir));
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
