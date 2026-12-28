import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { check, validateSuites } from '../mcp-servers/skills-gateway-mcp/evals/golden-scorer.mjs';

const suites = ['golden', 'retrieval', 'budget'].map(name => JSON.parse(readFileSync(
  new URL(`../mcp-servers/skills-gateway-mcp/evals/skills-gateway-${name}.json`, import.meta.url), 'utf8')));
const reply = (text, isError) => ({ content: [{ type: 'text', text }], isError });
const base = { id: 'example', tool: 'search_skills', input: { query: 'example', max_results: 1 }, scoring: 'schema-valid' };

test('all suites have distinct IDs and recognized scoring contracts', () => {
  assert.equal(validateSuites(suites).length, 23);
  const suite = tests => ({ server: 'skills-gateway-mcp', tests });
  assert.throws(() => validateSuites([suite([base]), suite([base])]), /duplicate/);
  for (const change of [{ id: ' ' }, { scoring: 'unused' }, { expected_is_error: 'false' }, { max_results_chars: 10 }]) {
    assert.throws(() => validateSuites([suite([{ ...base, ...change }])]));
  }
  assert.throws(() => validateSuites([suite([])]));
});

test('normal cases require nonblank text and default to success', () => {
  assert.deepEqual(check(base, reply('ok')), []);
  for (const result of [null, {}, { content: [] }, reply(' '), reply(23), reply('oops', true), reply('ok', 'false')]) {
    assert.ok(check(base, result).length);
  }
  assert.deepEqual(check({ ...base, expected_is_error: true }, reply('invalid', true)), []);
});

test('ranked paths must be exact hit metadata within the requested limit', () => {
  const entry = { ...base, scoring: 'ranked-path', expected_path: 'agents/target.md' };
  const hit = name => `### ${name} — agent · score 10\npath: agents/${name}.md\ndesc: agents/target.md`;
  assert.deepEqual(check(entry, reply(hit('target'))), []);
  for (const text of [hit('other'), hit('other') + '.extra\npath: agents/target.md', 'path: agents/target.md',
    hit('target.md.extra'), hit('other') + '\n\n' + hit('target')]) {
    assert.ok(check(entry, reply(text)).length, text);
  }
});

test('section must be a strict subset of the same successful full document', () => {
  const entry = { tool: 'load_skill', scoring: 'section-budget' };
  const section = reply('# a\npath: a.md\n\n## Title\nExample');
  const full = '# a\npath: a.md\n\nIntroduction\n## Title\nExample';
  assert.deepEqual(check(entry, section, { full: reply(full) }), []);
  for (const other of [undefined, section, reply(full, true), reply(full.replace('a.md', 'b.md')), reply(full.replace('Example', 'Different'))]) {
    assert.ok(check(entry, section, { full: other }).length);
  }
});

test('rule body mentions cannot impersonate a ranked rule', () => {
  const entry = { ...base, tool: 'find_rule', scoring: 'ranked-path', expected_path: 'rules/target.md' };
  const header = '1 rule(s) for "example":\n\n';
  const body = '## target\npath: rules/target.md\n\nGuidance';
  assert.deepEqual(check(entry, reply(header + body)), []);
  assert.ok(check(entry, reply(header + '## other\npath: rules/other.md\n\n' + body)).length);
});

test('listing and result budgets apply at the boundary', () => {
  const tools = [{ name: 'load_skill' }];
  const meta = { tool: '__meta_list_tools', expected_tool_names_include: ['load_skill'], max_listing_chars: JSON.stringify(tools).length };
  assert.deepEqual(check(meta, null, { tools }), []);
  assert.ok(check({ ...meta, max_listing_chars: meta.max_listing_chars - 1 }, null, { tools }).length);
  assert.ok(check(meta, null, { tools: [] }).length);
  assert.deepEqual(check({ ...base, max_result_chars: 2 }, reply('ok')), []);
  assert.ok(check({ ...base, max_result_chars: 1 }, reply('ok')).length);
});
