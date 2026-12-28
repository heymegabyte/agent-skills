#!/usr/bin/env node
// node bin/score-rule-impact.mjs [--json]
// Requires Python 3 and PyYAML, as do the similarity reports.
// Maximum 95 points. Five inbound mentions earn 20, three hook scripts
// earn 25, any pack earns 20 and priority 1/2/other earns 30/15/5.
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { linksInText } from './lib/crosslinks.mjs';
import { report } from './lib/rule-similarity.mjs';

function hookTokens() {
  const directory = join(homedir(), '.claude', 'hooks');
  const info = lstatSync(directory, { throwIfNoEntry: false });
  if (!info) return [];
  if (!info.isDirectory()) throw new Error('Expected a local hook directory');
  const scripts = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!/\.(?:py|sh|bash|zsh|[cm]?[jt]s)$/.test(entry.name)) continue;
    if (!entry.isFile()) throw new Error('Expected a regular hook script: ' + entry.name);
    const text = readFileSync(join(directory, entry.name), 'utf8');
    scripts.push(new Set(text.match(/[a-zA-Z0-9_-]+/g)));
  }
  return scripts;
}

function rank(rules) {
  const inbound = new Map(rules.map(({ slug }) => [slug, 0]));
  for (const { slug, body } of rules) {
    for (const link of linksInText(body)) {
      const target = link.slug.replace(/^rules\//, '').replace(/\.md$/, '');
      if (target !== slug && inbound.has(target)) inbound.set(target, inbound.get(target) + 1);
    }
  }
  const scripts = hookTokens();
  return rules
    .map(({ slug, owners, priority }) => {
      const crosslinks = inbound.get(slug);
      const alias = slug.replaceAll('-', '_');
      const hooks = scripts.filter((tokens) => tokens.has(slug) || tokens.has(alias)).length;
      const packs = owners.size;
      const total = Math.round(
        Math.min(crosslinks, 5) * 4 +
          (Math.min(hooks, 3) * 25) / 3 +
          (packs ? 20 : 0) +
          (priority === 1 ? 30 : priority === 2 ? 15 : 5),
      );
      return { slug, total, crosslinks, hooks, packs, priority };
    })
    .sort((a, b) => b.total - a.total); // Stable sort retains catalog slug order for ties.
}

report(
  ({ rules, json }) => {
    const scored = rank(rules);
    if (json) {
      console.log(JSON.stringify({ rules: scored }, null, 2));
      return;
    }
    console.log('Score | Rule | Crosslinks | Hooks | Packs | Priority');
    console.log('--: | :-- | --: | --: | --: | --:');
    for (const r of scored) {
      console.log(
        [
          String(r.total).padStart(5),
          r.slug.padEnd(44),
          String(r.crosslinks).padStart(9),
          String(r.hooks).padStart(5),
          String(r.packs).padStart(5),
          String(r.priority).padStart(8),
        ].join(' | '),
      );
    }
  },
  { impact: true },
);
