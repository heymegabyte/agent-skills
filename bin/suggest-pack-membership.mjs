#!/usr/bin/env node
// Suggest additional packs for one --rule slug or discover all unassigned rules.
// Use --json for machine-readable output.
import { report, similarity } from './lib/rule-similarity.mjs';

report(
  ({ rules, packs, target, json }) => {
    const targets = rules.filter((rule) => (target ? rule.slug === target : !rule.owners.size));
    const candidates = packs
      .filter((pack) => targets.some((rule) => !rule.owners.has(pack.name)))
      .map(({ name, entries }) => {
        const grams = new Set();
        for (const rule of entries) for (const gram of rule.grams) grams.add(gram);
        return { name, grams };
      });
    const results = targets.map(({ slug, grams }) => ({
      rule: slug,
      suggestions: candidates
        .map((pack) => ({ pack: pack.name, score: similarity(grams, pack.grams) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score),
    }));
    if (json) {
      console.log(JSON.stringify(results, null, 2));
    } else {
      if (!results.length) console.log('All rules already belong to a pack.');
      for (const r of results) {
        console.log(`\n  ${r.rule} — ranked pack suggestions:`);
        for (const s of r.suggestions) {
          const bar = '█'.repeat(Math.round(s.score * 30));
          console.log(`    ${(s.score * 100).toFixed(1)}%  ${s.pack.padEnd(20)} ${bar}`);
        }
      }
    }
  },
  { select: true },
);
