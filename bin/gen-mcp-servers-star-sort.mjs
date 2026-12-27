#!/usr/bin/env node
/**
 * Generate control-plane/awesome-mcp-servers-by-stars.md — every MCP server in
 * punkpeye/awesome-mcp-servers, sorted by GitHub stars (descending).
 *
 * @remarks Uses `gh api graphql` with batched aliased repository() lookups and
 * ERROR-TOLERANT parsing: a missing/renamed repo yields `null` for its alias
 * (recorded as unresolved) without aborting the batch — no slow bisect retries.
 * @example node bin/gen-mcp-servers-star-sort.mjs
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const gh = (args) => {
  try { return execFileSync('gh', args, { maxBuffer: 128 * 1024 * 1024, encoding: 'utf8' }); }
  catch (e) { return (e.stdout || '').toString(); } // GraphQL errors still return partial data on stdout
};

const readme = gh(['api', 'repos/punkpeye/awesome-mcp-servers/contents/README.md', '-H', 'Accept: application/vnd.github.raw']);
const RE = /github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]){0,38})\/([A-Za-z0-9._-]{1,100})/g;
const BAD = new Set(['sponsors', 'topics', 'orgs', 'apps', 'settings', 'login', 'features', 'about', 'marketplace', 'collections', 'users', 'search', 'notifications', 'pulls', 'issues']);
const seen = new Map();
for (let m; (m = RE.exec(readme)); ) {
  const owner = m[1];
  const repo = m[2].replace(/\.git$/, '').replace(/[.)\].,]+$/, '');
  if (!repo || BAD.has(owner.toLowerCase())) continue;
  if (owner === 'punkpeye' && repo === 'awesome-mcp-servers') continue;
  const key = `${owner}/${repo}`;
  if (!seen.has(key)) seen.set(key, { owner, repo });
}
const repos = [...seen.values()];
const resolved = [];
const unresolved = [];
const B = 60;
for (let i = 0; i < repos.length; i += B) {
  const batch = repos.slice(i, i + B);
  const q = 'query{' + batch.map((r, k) => `r${k}:repository(owner:${JSON.stringify(r.owner)},name:${JSON.stringify(r.repo)}){nameWithOwner stargazerCount}`).join(' ') + '}';
  let data = null;
  try { data = JSON.parse(gh(['api', 'graphql', '-f', `query=${q}`])).data; } catch { /* keep null */ }
  batch.forEach((r, k) => {
    const node = data && data[`r${k}`];
    if (node && typeof node.stargazerCount === 'number') resolved.push({ repo: node.nameWithOwner, stars: node.stargazerCount });
    else unresolved.push(`${r.owner}/${r.repo}`);
  });
  process.stderr.write(`\r${Math.min(i + B, repos.length)}/${repos.length} (ok=${resolved.length})`);
}
resolved.sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo));
const out = [
  '# Awesome MCP Servers — Sorted by GitHub Stars', '',
  '> Generated from [punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers). `generated_at: 2026-12-27`. Star counts via GitHub GraphQL and drift over time — regenerate with `node bin/gen-mcp-servers-star-sort.mjs`.', '',
  `Total repo links: **${repos.length}** · resolved: **${resolved.length}** · unresolved (renamed/deleted/private): **${unresolved.length}**`, '',
  '| # | Repo | Stars |', '|---:|---|---:|',
  ...resolved.map((r, i) => `| ${i + 1} | [${r.repo}](https://github.com/${r.repo}) | ${r.stars.toLocaleString()} |`),
];
if (unresolved.length) out.push('', '## Unresolved (renamed / deleted / private)', '', ...unresolved.sort().map((u) => `- \`${u}\``));
writeFileSync('control-plane/awesome-mcp-servers-by-stars.md', out.join('\n') + '\n');
console.log(`\nDONE: ${resolved.length} resolved, ${unresolved.length} unresolved → control-plane/awesome-mcp-servers-by-stars.md`);
