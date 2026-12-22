/** Static inspection only. Parse repository text without loading server modules. */
import { parse } from '@babel/parser';
import { createHash } from 'node:crypto';
import { visit } from 'jsonc-parser';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const position = n => n ? [n.loc.start.line, n.loc.end.line] : null;
const literal = n => n?.type === 'StringLiteral' ? n.value : undefined;
const key = p => p?.computed ? undefined : (literal(p?.key) ?? p?.key?.name);
const prop = (obj, name) => obj?.properties?.find(p => key(p) === name)?.value;
const call = n => n?.type === 'CallExpression' ? n.callee?.property?.name ?? n.callee?.name : undefined;
const unwrap = n => ['TSAsExpression', 'TSSatisfiesExpression'].includes(n?.type) ? unwrap(n.expression) : n;
const pathOf = n => n?.type === 'Identifier' ? n.name : n?.type === 'MemberExpression' && !n.computed
  ? pathOf(n.object) + '.' + n.property.name : '';
const functions = new Set(['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration']);
const dangerous = /\b(delete_|cancel_|void_|refund_|remove_|destroy_|purge_|revoke_|deactivate_)/i;
const stub = /\/\/\s*TODO|throw new Error\(['"](?:not implemented|TODO)['"]\)|NOT_IMPLEMENTED|stub: true/i;

function walk(node, visitor) {
  if (!node?.type || visitor(node) === false) return;
  for (const [field, value] of Object.entries(node)) {
    if (['loc', 'extra', 'leadingComments', 'trailingComments', 'innerComments'].includes(field)) continue;
    if (Array.isArray(value)) for (const child of value) walk(child, visitor);
    else if (value?.type) walk(value, visitor);
  }
}

function parseFile(filename) {
  const text = readFileSync(filename, 'utf8');
  const { program } = parse(text, { sourceType: 'module', plugins: ['typescript'] });
  const declarations = new Map();
  const imports = new Map();
  for (let stmt of program.body) {
    if (stmt.type === 'ExportNamedDeclaration') stmt = stmt.declaration;
    if (stmt?.type === 'ImportDeclaration') {
      for (const item of stmt.specifiers) imports.set(item.local.name, stmt.source.value);
    }
    if (stmt?.type === 'FunctionDeclaration') declarations.set(stmt.id.name, stmt);
    for (const d of stmt?.declarations ?? []) {
      if (d.id.name) declarations.set(d.id.name, unwrap(d.init));
    }
  }
  return { text, program, declarations, imports };
}

function chain(n) {
  const calls = new Map();
  for (let node = n; node?.type === 'CallExpression'; node = node.callee.object) {
    calls.set(call(node), node.arguments);
  }
  return calls;
}

function zodType(node) {
  const calls = chain(node);
  if (calls.has('int')) return 'integer';
  if (calls.has('enum')) return 'string';
  if (calls.has('record')) return 'object';
  return ['string', 'number', 'boolean', 'array', 'object'].find(type => calls.has(type));
}

function checkEnum(name, field, json, parser, issue) {
  const calls = chain(parser);
  const values = prop(json, 'enum');
  if (values) {
    const parsed = calls.get('enum')?.[0]?.elements?.map(literal);
    const listed = values.elements?.map(literal);
    if (!parsed || !listed?.length || listed.some(v => v === undefined) ||
        JSON.stringify(listed.sort()) !== JSON.stringify(parsed.sort())) {
      issue(name, 'schema-enum', field + ' enum differs from the parser');
    }
  }
  const items = prop(json, 'items');
  if (items) checkEnum(name, field + '[]', items, calls.get('array')?.[0], issue);
}

function collectHandlers(fn, source, issue) {
  const live = new Map();
  const disabled = [];
  const req = fn?.params?.[0]?.name;
  const target = req + '.params.name';
  const aliases = new Set([target]);
  function add(name, node, inactive) {
    if (inactive) { disabled.push({ name, span: position(node) }); return; }
    if (live.has(name)) issue(name, 'duplicate-handler', 'Multiple live handlers');
    const schemas = new Set();
    walk(node, n => {
      if (['parse', 'safeParse'].includes(call(n))) {
        const id = n.callee.object?.name;
        if (id?.endsWith('InputSchema')) schemas.add(id);
      }
    });
    if (stub.test(source.slice(node.start, node.end))) issue(name, 'stub-handler', 'Unimplemented branch');
    live.set(name, { span: position(node), schemas: [...schemas] });
  }
  function visit(root, inactive = false) {
    walk(root, n => {
      if (functions.has(n.type)) return false;
      if (n.type === 'VariableDeclarator' && pathOf(n.init) === req + '.params') {
        for (const p of n.id.properties ?? []) if (key(p) === 'name') aliases.add(p.value.name);
      }
      if (n.type === 'IfStatement') {
        const test = n.test;
        const guarded = test.type === 'LogicalExpression' && test.operator === '&&' && test.left.value === false;
        const expr = guarded ? test.right : test;
        const dead = inactive || guarded || test.value === false;
        if (expr.operator === '===' && aliases.has(pathOf(expr.left)) && literal(expr.right)) {
          add(literal(expr.right), n.consequent, dead);
        } else visit(n.consequent, dead);
        if (n.alternate) visit(n.alternate, inactive || test.value === true);
        return false;
      }
      if (n.type === 'SwitchStatement') {
        if (aliases.has(pathOf(n.discriminant))) {
          for (const branch of n.cases) if (literal(branch.test)) add(literal(branch.test), branch, inactive);
        }
        return false;
      }
    });
  }
  visit(fn?.body);
  return { live, disabled };
}

function parsePolicy(text) {
  const rules = JSON.parse(text);
  // JSON.parse retains only the last occurrence. Inspect decoded keys at each depth.
  const stack = [];
  visit(text, {
    onObjectBegin() { stack.push(new Set()); },
    onObjectEnd() { stack.pop(); },
    onObjectProperty(name) {
      const keys = stack.at(-1);
      if (keys.has(name)) throw new Error('Duplicate pruning policy key');
      keys.add(name);
    },
  });
  return rules;
}

function matchesInventory(values, names) {
  return Array.isArray(values) && values.length > 0 && values.length === names.size
    && new Set(values).size === names.size && values.every(name => names.has(name));
}

// Keep this inventory independent of file discovery so deletion cannot disable validation.
const requiredPolicies = new Set([
  'github-mcp', 'github-hardened-mcp', 'openai-hardened-mcp', 'posthog-hardened-mcp',
  'square-mcp', 'square-hardened-mcp', 'stripe-mcp', 'stripe-hardened-mcp',
]);
const policyFields = new Set([
  'allowlist', 'keep', 'strategy', 'categories', 'after_count', 'before_count',
  'original_tool_count', 'pruned_tool_count', 'version', 'description', '_comment', 'pruned_at', 'pruned_on',
]);

function policyMismatch(rules, names) {
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  if (!object(rules) || Object.hasOwn(rules, 'allowlist') === Object.hasOwn(rules, 'keep')
    || (Object.hasOwn(rules, 'strategy') && (rules.strategy !== 'name' || !Object.hasOwn(rules, 'keep')))) {
    return 'Expected one allowlist or literal name selector';
  }
  if (Object.keys(rules).some(key => !policyFields.has(key))) return 'Unsupported pruning policy field';
  let allowed = rules.allowlist;
  if (Array.isArray(rules.keep)) {
    // Only decode anchored identifiers. Never execute patterns from the policy.
    allowed = rules.keep.map(item => typeof item === 'string' && /^\^([a-zA-Z0-9_/-]+)\$$/.exec(item)?.[1]);
  }
  if (!matchesInventory(allowed, names)) return 'Tool list differs from the pruning policy';
  for (const field of ['after_count', 'pruned_tool_count']) {
    if (Object.hasOwn(rules, field) && rules[field] !== names.size) return 'Incorrect current tool count';
  }
  if (Object.hasOwn(rules, 'before_count') && Object.hasOwn(rules, 'original_tool_count')
    && rules.before_count !== rules.original_tool_count) return 'Conflicting original tool counts';
  for (const field of ['before_count', 'original_tool_count']) {
    if (Object.hasOwn(rules, field) && (!Number.isSafeInteger(rules[field]) || rules[field] < names.size)) {
      return 'Invalid original tool count';
    }
  }
  if (Object.hasOwn(rules, 'categories')) {
    const groups = rules.categories;
    if (!object(groups) || Object.entries(groups).some(([key, list]) => !key.trim() || !Array.isArray(list) || !list.length)
      || !matchesInventory(Object.values(groups).flat(), names)) {
      return 'Categories must assign every listed tool exactly once';
    }
  }
}

function checkPolicy(dir, names, issue) {
  const file = join(dir, '.mcp-prune-rules.json');
  try {
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat) {
      if (requiredPolicies.has(basename(dir))) issue('*', 'policy-drift', 'Missing required pruning policy');
      return false;
    }
    if (!stat.isFile()) {
      issue('*', 'policy-drift', 'Expected a regular pruning policy file');
      return false;
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file));
    const mismatch = policyMismatch(parsePolicy(text), names);
    if (!mismatch) return true;
    issue('*', 'policy-drift', mismatch);
  } catch {
    issue('*', 'policy-drift', 'Cannot read an unambiguous JSON pruning policy');
  }
  return false;
}

export function inspectServer(dir) {
  const server = basename(dir);
  const violations = [];
  const tools = [];
  const notices = [];
  const issue = (tool, kind, detail) => violations.push({ tool, kind, detail });
  const result = { server, tools, violations, notices, disabled: [], schemas: [], policy: false };
  const src = join(dir, 'mcp-server/src');
  const file = join(src, 'index.ts');
  if (!existsSync(file)) {
    issue('*', 'missing-entry', 'Missing mcp-server/src/index.ts');
    return result;
  }
  try {
    const entry = parseFile(file);
    const callbacks = new Map();
    const registrations = [];
    walk(entry.program, n => {
      if (call(n) === 'setRequestHandler') {
        const [schema, handler] = n.arguments;
        if (callbacks.has(schema.name)) issue('*', 'duplicate-registration', schema.name);
        callbacks.set(schema.name, handler);
      } else if (['server.tool', 'server.registerTool'].includes(pathOf(n.callee))) registrations.push(n);
    });
    const list = callbacks.get('ListToolsRequestSchema');
    const dispatch = callbacks.get('CallToolRequestSchema');
    const { live, disabled } = collectHandlers(dispatch, entry.text, issue);
    result.disabled = disabled;
    const payload = list?.body?.type === 'BlockStatement'
      ? list.body.body.find(stmt => stmt.type === 'ReturnStatement')?.argument : list?.body;
    const expression = prop(unwrap(payload), 'tools');
    let definitions = entry;
    let items = unwrap(expression)?.elements;
    const mapped = pathOf(expression?.callee) === 'TOOL_DEFINITIONS.map';
    const factory = call(expression) === 'listToolsPayload';
    if (mapped || factory) {
      const binding = factory ? 'listToolsPayload' : 'TOOL_DEFINITIONS';
      if (entry.imports.get(binding) === './tools.js') definitions = parseFile(join(src, 'tools.ts'));
      items = definitions.declarations.get('TOOL_DEFINITIONS')?.elements;
      const mapping = factory ? definitions.declarations.get(binding)?.body.body.find(n => n.type === 'ReturnStatement')?.argument : expression;
      const fields = mapping?.arguments?.[0]?.body;
      if (pathOf(mapping?.callee) !== 'TOOL_DEFINITIONS.map' ||
          !['name', 'description', 'inputSchema'].every(k => {
            const val = prop(fields, k);
            return pathOf(call(val) === 'toJsonSchema' ? val.arguments[0] : val) === 'tool.' + k;
          })) issue('*', 'unsupported-map', 'Cannot confirm tool projection');
    }
    if (factory) {
      const methods = new Set();
      walk(dispatch?.body, n => {
        if (call(n)) methods.add(pathOf(n.callee));
      });
      const registry = definitions.declarations.get('TOOLS_BY_NAME');
      if (!methods.has('TOOLS_BY_NAME.get') || !methods.has('tool.handler') || !methods.has('tool.inputSchema.safeParse')
        || pathOf(registry?.arguments?.[0]?.callee) !== 'TOOL_DEFINITIONS.map') {
        issue('*', 'missing-dispatch', 'Cannot verify registry dispatch');
      }
    }
    const names = new Set();
    const schemas = new Map();
    for (const [id, decl] of definitions.declarations) {
      if (!id.endsWith('InputSchema')) continue;
      const calls = chain(decl);
      const shape = (calls.get('object') ?? calls.get('strictObject'))?.[0];
      const info = { id, span: position(decl), properties: shape?.properties?.map(p => key(p)) ?? [],
        types: Object.fromEntries((shape?.properties ?? []).map(p => [key(p), zodType(p.value)])),
        required: shape?.properties?.filter(p => {
          const c = chain(p.value);
          return !c.has('optional') && !c.has('default') && !c.has('nullish');
        }).map(key) ?? [] };
      schemas.set(id, { info, calls, shape });
      result.schemas.push(info);
    }
    function register(name, desc, node, schema) {
      if (!name?.trim()) { issue('*', 'missing-name', 'Expected a literal tool name'); return; }
      if (names.has(name)) issue(name, 'duplicate-tool', 'Duplicate advertised name');
      names.add(name);
      if (!desc?.trim()) issue(name, 'missing-description', 'Missing description');
      if (!/^[A-Za-z0-9_.-]{1,128}$/.test(name)) notices.push({ tool: name, kind: 'legacy-name' });
      if (dangerous.test(name) && !node.leadingComments?.some(c => /@dangerous/.test(c.value))) {
        issue(name, 'missing-dangerous-annotation', 'Missing @dangerous annotation');
      }
      const handler = live.get(name);
      if (!handler) issue(name, 'unhandled-tool', 'No active handler');
      tools.push({ name, description: desc, span: position(node), handler: handler?.span, schema });
    }
    for (const item of items ?? []) {
      if (factory) {
        const sdk = call(item) === 'sdkTool';
        if (!sdk && call(item) !== 'defineTool') { issue('*', 'unknown-factory', 'Unsupported builder'); continue; }
        const args = item.arguments;
        const name = literal(args[0]);
        const input = args[sdk ? 2 : 3];
        if (!input || !(call(input) === 'object' || definitions.declarations.has(input.name) || definitions.imports.has(input.name))) {
          issue(name, 'missing-zod-schema', 'Missing factory schema');
        }
        if (functions.has(args[sdk ? 3 : 4]?.type)) live.set(name, { span: position(args[sdk ? 3 : 4]) });
        register(name, literal(args[sdk ? 1 : 2]), item, input?.name ?? 'inline');
        continue;
      }
      const name = literal(prop(item, 'name'));
      const schema = prop(item, 'inputSchema');
      const properties = prop(schema, 'properties');
      const fields = properties?.properties?.map(key) ?? [];
      const req = prop(schema, 'required');
      const required = req?.elements?.map(literal) ?? [];
      const handler = live.get(name);
      const schemaId = handler?.schemas?.[0];
      const match = schemas.get(schemaId);
      for (const obj of [item, schema, properties]) {
        const keys = obj?.properties?.map(key) ?? [];
        if (keys.some(k => !k)) issue(name, 'unknown-key', 'Expected literal property keys');
        if (new Set(keys).size !== keys.length) issue(name, 'duplicate-key', 'Duplicate object key');
      }
      if (literal(prop(schema, 'type')) !== 'object' || (properties && properties.type !== 'ObjectExpression')) {
        issue(name, 'invalid-schema', 'Expected an object input schema');
      }
      if ((req && !req.elements) || new Set(required).size !== required.length || required.some(k => !fields.includes(k))) {
        issue(name, 'invalid-required', 'Required keys must be unique declared fields');
      }
      if (!match?.shape || handler.schemas.length !== 1) issue(name, 'missing-zod-schema', 'Expected one Zod object parser in handler');
      else {
        for (const field of fields) {
          const type = literal(prop(prop(properties, field), 'type'));
          checkEnum(name, field, prop(properties, field), prop(match.shape, field), issue);
          const parserType = match.info.types[field];
          if (parserType && parserType !== type) issue(name, 'schema-type', field + ' advertises ' + type + ' but parses ' + parserType);
        }
        if (match.calls.has('passthrough')) issue(name, 'schema-passthrough', 'Use strict validation');
        for (const [part, values] of [['properties', fields], ['required', required]]) {
          const expected = match.info[part];
          if (expected.length !== values.length || values.some(k => !expected.includes(k))) {
            issue(name, 'schema-' + part, JSON.stringify({ advertised: values, parsed: expected }));
          }
        }
      }
      register(name, literal(prop(item, 'description')), item, schemaId);
    }
    for (const n of registrations) {
      const [id, description, schema, handler] = n.arguments;
      const name = literal(id);
      const modern = call(n) === 'registerTool';
      const input = modern ? prop(description, 'inputSchema') : schema;
      if (!input || input.name === 'undefined') issue(name, 'missing-zod-schema', 'Missing SDK input');
      if (functions.has((modern ? schema : handler)?.type)) live.set(name, { span: position(n) });
      register(name, literal(modern ? prop(description, 'description') : description), n, input?.name ?? 'inline');
    }
    if (!names.size) issue('*', 'no-tools-found', 'No verifiable tool declarations');
    for (const name of live.keys()) if (!names.has(name)) issue(name, 'orphaned-handler', 'Handler is absent from tools/list');
    if (stub.test(entry.text) && !violations.some(v => v.kind === 'stub-handler')) issue('*', 'global-stub', 'Unimplemented code');
    result.policy = checkPolicy(dir, names, issue);
    result.source = definitions === entry ? 'index.ts' : 'tools.ts';
    result.digest = createHash('sha256').update(JSON.stringify([...names])).digest('hex');
  } catch (err) {
    issue('*', 'inspection-error', err.message);
  }
  return result;
}
