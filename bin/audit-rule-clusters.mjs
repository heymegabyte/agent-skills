#!/usr/bin/env node
// audit-rule-clusters.mjs — pairwise 3-gram Jaccard similarity for ALL rule pairs.
// Skips pairs already in the same pack (intentional neighbors).
// Outputs top 10 most similar pairs with recommendation.
//
// Usage:
//   node bin/audit-rule-clusters.mjs
//   node bin/audit-rule-clusters.mjs --json

import { report, similarity } from './lib/rule-similarity.mjs';

report(({ rules, json }) => {
  const top10 = [];
  let totalPairs = 0;
  for (const [i, a] of rules.entries()) {
    for (let j = i + 1; j < rules.length; j++) {
      const b = rules[j];
      if (!a.owners.isDisjointFrom(b.owners)) continue;
      totalPairs++;
      const score = similarity(a.grams, b.grams);
      if (!score || (top10.length === 10 && score <= top10[9].score)) continue;
      top10.push({ a: a.slug, b: b.slug, score });
      top10.sort((left, right) => right.score - left.score);
      if (top10.length > 10) top10.pop();
    }
  }
  // Recommend: MERGE if >0.35, CROSS_LINK if >0.15, OK otherwise
  const results = top10.map((p) => {
    let rec;
    if (p.score > 0.35) rec = 'MERGE';
    else if (p.score > 0.15) rec = 'CROSS_LINK';
    else rec = 'OK';
    return { ...p, recommendation: rec };
  });

  if (json) {
    console.log(JSON.stringify({ totalPairs, top: results }, null, 2));
  } else {
    console.log(`Rule cluster audit — ${totalPairs} cross-pack pairs, top 10 by similarity:\n`);
    for (const r of results) {
      const bar = '█'.repeat(Math.round(r.score * 30));
      console.log(
        `  ${(r.score * 100).toFixed(1)}%  ${r.a.padEnd(40)} ${r.b.padEnd(40)} [${r.recommendation}]`,
      );
      console.log(`  ${''.padEnd(5)}  ${bar}`);
      console.log();
    }
    console.log('  Recommendation guide: MERGE (>0.35), CROSS_LINK (>0.15), OK (≤0.15)');
  }
});
