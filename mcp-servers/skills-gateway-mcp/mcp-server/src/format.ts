/** Shared text formatters for the MCP gateway and local CLI consumers. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stripFrontmatter, type IndexEntry } from './index-builder.js';
import { formatHits, safePrefix, searchEntries } from './search.js';

export const RULE_BODY_CAP = 4000;

/** `find_rule` result text for a topic. */
export function findRuleForMeasure(root: string, entries: readonly IndexEntry[], topic: string, limit = 3): string {
  const hits = searchEntries(entries, topic, { kind: 'rule', limit });
  if (hits.length === 0) return `No rule matches "${topic}".`;
  const blocks = hits.map((hit) => {
    let body = '';
    try {
      body = stripFrontmatter(readFileSync(join(root, hit.entry.path), 'utf-8'));
    } catch {
      throw new Error('Rule unavailable: ' + hit.entry.path);
    }
    const clipped =
      body.length > RULE_BODY_CAP
        ? `${safePrefix(body, RULE_BODY_CAP)}\n\n…(truncated — load_skill({ name: ${JSON.stringify(hit.entry.path)} }) for the rest)`
        : body;
    return `## ${hit.entry.name}\npath: ${hit.entry.path}\n\n${clipped.trimEnd()}`;
  });
  return `${hits.length} rule(s) for "${topic}":\n\n${blocks.join('\n\n---\n\n')}`;
}

/** `load_skill` result text for an exact entry name (full body, no sections). */
export function loadSkillForMeasure(root: string, entries: readonly IndexEntry[], name: string): string {
  const entry = entries.find(e => e.path === name) ?? entries.find(e => e.name === name);
  if (!entry) return `No entry named "${name}".`;
  const content = stripFrontmatter(readFileSync(join(root, entry.path), 'utf-8'));
  return `# ${entry.name} (${entry.kind})\npath: ${entry.path}\n\n${content}`;
}

export { formatHits, searchEntries };
