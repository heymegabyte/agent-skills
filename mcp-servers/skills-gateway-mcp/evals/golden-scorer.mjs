import assert from 'node:assert/strict';

const listing = '__meta_list_tools';
const modes = new Set(['schema-valid', 'exact-match-keys', 'error-shape', 'ranked-path', 'section-budget']);
const nonblank = value => typeof value === 'string' && value.trim().length > 0;

export function validateSuites(suites) {
  assert.ok(Array.isArray(suites) && suites.length, 'missing suites');
  const ids = new Set();
  return suites.flatMap(suite => {
    assert.equal(suite.server, 'skills-gateway-mcp');
    assert.ok(Array.isArray(suite.tests) && suite.tests.length, 'empty suite');
    for (const t of suite.tests) {
      assert.ok(nonblank(t.id) && t.id === t.id.trim(), 'invalid ID');
      assert.ok(!ids.has(t.id), `duplicate ID ${t.id}`);
      ids.add(t.id);
      const meta = t.tool === listing;
      const bounds = meta ? ['expected_tool_count_min', 'expected_tool_count_max', 'max_listing_chars']
        : ['min_result_chars', 'max_result_chars'];
      const lists = meta ? ['expected_tool_names_include'] : ['expected_contains', 'expected_not_contains'];
      const fields = new Set(['id', '_comment', 'tool', 'scoring', ...bounds, ...lists]);
      if (!meta) {
        assert.ok(['search_skills', 'find_rule', 'load_skill'].includes(t.tool), t.id);
        assert.ok(t.input && typeof t.input === 'object' && !Array.isArray(t.input), t.id);
        fields.add('input');
        fields.add('expected_is_error');
        if ('expected_is_error' in t) assert.equal(typeof t.expected_is_error, 'boolean', t.id);
      }
      assert.ok(meta ? t.scoring === listing : modes.has(t.scoring), `unknown scoring for ${t.id}`);
      if (t.scoring === 'ranked-path') {
        fields.add('expected_path');
        assert.ok(['search_skills', 'find_rule'].includes(t.tool) && nonblank(t.expected_path), t.id);
        assert.ok(Number.isInteger(t.input.max_results) && t.input.max_results > 0, t.id);
      }
      if (t.scoring === 'section-budget') {
        assert.ok(t.tool === 'load_skill' && nonblank(t.input.name) && t.input.sections?.length === 1, t.id);
      }
      if (t.scoring === 'error-shape') assert.equal(typeof t.expected_is_error, 'boolean', t.id);
      if (t.scoring === 'exact-match-keys') assert.ok(t.expected_contains, t.id);
      for (const key of Object.keys(t)) {
        assert.ok(fields.has(key), `unknown field ${key} for ${t.id}`);
        if (bounds.includes(key)) assert.ok(Number.isSafeInteger(t[key]) && t[key] >= 0, t.id);
        if (lists.includes(key)) assert.ok(Array.isArray(t[key]) && t[key].length && t[key].every(nonblank), t.id);
      }
    }
    return suite.tests;
  });
}

function textOf(result) {
  if (!Array.isArray(result?.content)) return '';
  return result.content.filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text).join('\n');
}

function pathsOf(tool, text) {
  const pattern = tool === 'find_rule'
    ? /(?:^|\n\n---\n\n|^\d+ rule\(s\) for [^\n]+:\n\n)## [^\n]+\npath: ([^\n]+)/g
    : /^### [^\n]+ — [^\n]+\npath: ([^\n]+)/gm;
  return Array.from(text.matchAll(pattern), match => match[1]);
}

export function check(t, result, { tools = [], full } = {}) {
  const failures = [];
  if (t.tool === listing) {
    const names = tools.map(tool => tool.name);
    if (!names.length || new Set(names).size !== names.length || !names.every(nonblank)) failures.push('invalid tool listing');
    if (names.length < t.expected_tool_count_min || names.length > t.expected_tool_count_max) failures.push(`unexpected tool count ${names.length}`);
    for (const name of t.expected_tool_names_include ?? []) if (!names.includes(name)) failures.push(`missing tool ${name}`);
    if (JSON.stringify(tools).length > t.max_listing_chars) failures.push('tool listing exceeds character budget');
    return failures;
  }

  const text = textOf(result);
  if (!nonblank(text)) failures.push('missing nonblank text');
  const expected = t.expected_is_error ?? false;
  if ((result?.isError === undefined ? false : result.isError) !== expected) failures.push(`expected isError=${expected}`);
  if (text.length > t.max_result_chars || text.length < t.min_result_chars) failures.push(`unexpected result length ${text.length}`);
  for (const needle of t.expected_contains ?? []) if (!text.includes(needle)) failures.push(`missing text ${JSON.stringify(needle)}`);
  for (const needle of t.expected_not_contains ?? []) if (text.includes(needle)) failures.push(`unexpected text ${JSON.stringify(needle)}`);

  if (t.scoring === 'ranked-path') {
    const paths = pathsOf(t.tool, text);
    if (paths.length > t.input.max_results || !paths.includes(t.expected_path)) {
      failures.push(`expected ${t.expected_path} within top ${t.input.max_results}, got ${paths.join(', ')}`);
    }
  }
  if (t.scoring === 'section-budget') {
    const whole = textOf(full);
    const split = text.indexOf('\n\n');
    if ((full?.isError !== undefined && full.isError !== false) || full?.structuredContent?.nextCursor ||
        split < 1 || text.length >= whole.length || !whole.startsWith(text.slice(0, split + 2)) ||
        !nonblank(text.slice(split + 2)) || !whole.slice(split + 2).includes(text.slice(split + 2))) {
      failures.push('section must be a shorter excerpt of the same successful full load');
    }
  }
  return failures;
}
