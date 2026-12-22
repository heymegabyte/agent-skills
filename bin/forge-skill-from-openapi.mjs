#!/usr/bin/env node
/**
 * forge-skill-from-openapi.mjs
 * Auto-generates Claude Code skills from an OpenAPI 3.0/3.1 spec.
 *
 * Usage:
 *   node bin/forge-skill-from-openapi.mjs <openapi-url-or-path> <output-dir> \
 *     [--name <skill-name>] [--triggers <comma-separated>] [--base-url <url>]
 *
 * Zero npm-install required — uses only node:* built-ins + global fetch (Node 24+).
 * YAML support: attempts to use `js-yaml` if installed; else rejects non-JSON specs.
 */

import { modelDoc } from './lib/forge-model-docs.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, join, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { isUtf8 } from 'node:buffer';
import { parseArgs } from 'node:util';

import { lstat, stat, mkdtemp, rename, rm } from 'node:fs/promises';

// The caller owns the output parent. Never follow a link at or below the selected root.
async function inspectOutput(file) {
  try { return await lstat(file); }
  catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

async function saveOutputs(files, root, source, overwrite) {
  const input = /^https?:\/\//.test(source) ? null : await stat(source);
  const directories = new Set([root]);
  const pending = [];
  for (const [file, text] of files) {
    const parents = [];
    for (let dir = dirname(file); dir !== root; dir = dirname(dir)) {
      if (dir === dirname(dir)) throw new Error('Invalid output path');
      parents.push(dir);
    }
    for (const parent of parents.reverse()) directories.add(parent);
    pending.push({ file, bytes: Buffer.from(text, 'utf8') });
  }
  for (const dir of directories) {
    const entry = await inspectOutput(dir);
    if (entry && !entry.isDirectory()) throw new Error('Expected physical output directory: ' + dir);
  }
  const changes = [];
  for (const { file, bytes } of pending) {
    const prior = await inspectOutput(file);
    if (prior) {
      if (!prior.isFile()) throw new Error('Expected regular file: ' + file);
      if (input && prior.dev === input.dev && prior.ino === input.ino) throw new Error('Cannot replace input spec');
      if (prior.size === bytes.length && bytes.equals(await readFile(file))) continue;
      if (!overwrite) throw new Error('Refusing to overwrite ' + file + '. Use a fresh directory or --overwrite.');
    }
    changes.push({ file, bytes, prior });
  }
  for (const dir of directories) await mkdir(dir, { recursive: true });
  for (const { file, bytes, prior } of changes) {
    if (!prior) {
      await writeFile(file, bytes, { flag: 'wx' });
      continue;
    }
    // Replace the directory entry, never truncate another name for the same inode.
    const staging = await mkdtemp(join(dirname(file), '.forge-'));
    try {
      const next = join(staging, 'output');
      await writeFile(next, bytes, { flag: 'wx', mode: prior.mode & 0o777 });
      const current = await lstat(file);
      if (current.dev !== prior.dev || current.ino !== prior.ino || current.ctimeMs !== prior.ctimeMs)
        throw new Error('Output changed during generation: ' + file);
      await rename(next, file);
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  }
}

// ── helpers ──────────────────────────────────────────────────────────────────

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60).replace(/-$/, '');
}

function titlify(str) {
  return String(str)
    .replace(/[-_/{}]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** Inline template substitution — no Handlebars dep */
function tpl(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{{${k}}}`
  );
}

function argumentsFor(argv) {
  const { positionals, values, tokens } = parseArgs({
    args: argv, allowPositionals: true, tokens: true,
    options: {
      name: { type: 'string' }, triggers: { type: 'string' }, 'base-url': { type: 'string' },
      target: { type: 'string', default: 'skill' }, transport: { type: 'string', default: 'stdio' },
      harden: { type: 'boolean' }, overwrite: { type: 'boolean' },
    },
  });
  const options = tokens.filter(token => token.kind === 'option').map(token => token.name);
  if (new Set(options).size !== options.length) throw new Error('Repeated generator option');
  if (positionals.length !== 2 || positionals.some(arg => !arg.trim())) throw new Error('Expected a spec and output directory');
  if (!['skill', 'mcp-server'].includes(values.target)) throw new Error('Unknown --target');
  if (!['stdio', 'http'].includes(values.transport)) throw new Error('Unknown --transport');
  if (values.name !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.name)) throw new Error('Expected a lowercase slug for --name');
  return { positional: positionals, flags: values };
}

/** Load and parse an OpenAPI spec from URL or file path */
async function loadSpec(source) {
  let bytes;

  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source, {
      signal: AbortSignal.timeout(30_000),
      headers: { 'User-Agent': 'forge-skill/1.0', Accept: 'application/json, application/yaml, */*' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${source}`);
    bytes = Buffer.from(await res.arrayBuffer());
  } else {
    const filePath = resolve(process.cwd(), source);
    bytes = await readFile(filePath);
  }

  if (!isUtf8(bytes)) throw new Error('Expected a UTF-8 OpenAPI document.');
  const raw = bytes.toString('utf8');

  // Try JSON first
  const trimmed = raw.trimStart();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      throw new Error('Source looks like JSON but failed to parse.');
    }
  }

  const yaml = yamlParser();
  if (typeof yaml?.load !== 'function' || !yaml.JSON_SCHEMA)
    throw new Error('Expected js-yaml with load and JSON_SCHEMA exports.');
  return yaml.load(raw, { schema: yaml.JSON_SCHEMA });
}

function yamlParser() {
  const local = createRequire(import.meta.url);
  try {
    local.resolve('js-yaml');
  } catch (error) {
    // Only a missing optional dependency permits fallback. Never mask initialization errors.
    if (error.code !== 'MODULE_NOT_FOUND' || error.path) throw error;
    return globalYamlParser();
  }
  return local('js-yaml');
}

function globalYamlParser() {
  const volta = process.env.VOLTA_HOME ??
    (process.env.HOME && join(process.env.HOME, '.local/share/volta'));
  const roots = [
    () => volta && isAbsolute(volta) && join(volta, 'tools/image/packages/js-yaml/lib/node_modules'),
    () => execFileSync('npm', ['root', '-g'], {
      encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'],
    }).trim(),
  ];
  for (const locate of roots) {
    let root;
    try { root = locate(); } catch { continue; }
    if (!root || !isAbsolute(root) || !existsSync(join(root, 'js-yaml'))) continue;
    const loadGlobal = createRequire(join(root, 'forge.cjs'));
    return loadGlobal('./js-yaml');
  }
  throw new Error(
    'Spec appears to be YAML but js-yaml is not available.\n' +
      'Either convert to JSON or: npm i -g js-yaml'
  );
}

// ── schema → TypeScript type ──────────────────────────────────────────────────

// Keep wire names separate from TypeScript symbols. Each scope gets its own allocator.
const reserved = new Set(('arguments eval await break case catch class const continue debugger default delete do else enum export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void while with yield any boolean bigint never number object string symbol undefined unknown Array Record Promise JSON encodeURIComponent Blob ArrayBuffer FormData Headers appendQuery fields multipart').split(' '));

function identifier(raw) {
  const name = String(raw).replace(/[^a-zA-Z0-9_$]/g, '_') || '_';
  return /^\d/.test(name) || reserved.has(name) ? '_' + name : name;
}

function allocator(initial = []) {
  const used = new Set(initial);
  return raw => {
    const base = identifier(raw);
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base}_${n}`;
    used.add(name);
    return name;
  };
}

function refKey(ref, group) {
  const prefix = '#/components/' + group + '/';
  if (!ref.startsWith(prefix)) return undefined;
  try {
    return decodeURIComponent(ref.slice(prefix.length)).replace(/~1/g, '/').replace(/~0/g, '~');
  } catch { return undefined; }
}

function component(spec, group, value) {
  const seen = new Set();
  while (value?.$ref) {
    const key = refKey(value.$ref, group);
    if (!key || seen.has(key) || !Object.hasOwn(spec.components?.[group] ?? {}, key)) return undefined;
    seen.add(key);
    value = spec.components[group][key];
  }
  return value;
}

// Resolve only local JSON Pointers. Keep extensions available for lookups,
// but never enumerate extensions as HTTP paths.
function pathItems(spec) {
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  if (spec.paths !== undefined && !object(spec.paths)) throw new Error('Invalid OpenAPI paths');
  const paths = {};
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    if (path.startsWith('x-')) continue;
    if (!path.startsWith('/')) throw new Error('Invalid OpenAPI path ' + path);
    let current = item;
    const seen = new Set();
    let resolved = {};
    while (true) {
      if (!object(current) || seen.has(current)) throw new Error('Invalid or cyclic Path Item for ' + path);
      seen.add(current);
      const { $ref, ...local } = current;
      resolved = { ...local, ...resolved };
      if ($ref === undefined) break;
      if (typeof $ref !== 'string' || !$ref.startsWith('#/')) throw new Error('Expected a local Path Item reference for ' + path);
      current = spec;
      for (const part of decodeURIComponent($ref.slice(2)).split('/')) {
        const key = part.replace(/~1/g, '/').replace(/~0/g, '~');
        if (!current || !Object.hasOwn(current, key)) throw new Error('Unresolved Path Item for ' + path);
        current = current[key];
      }
    }
    paths[path] = resolved;
  }
  return paths;
}

function serverUrl(server) {
  return (server?.url ?? '').replace(/\{([^{}]+)\}/g, (_, key) => {
    const variable = server.variables?.[key];
    const value = variable?.default;
    if (typeof value !== 'string' || (variable.enum && !variable.enum.includes(value))) {
      throw new Error('Invalid default for server variable ' + key);
    }
    return value;
  });
}

function schemaToTs(schema, names, depth = 0) {
  if (schema === false) return 'never';
  if (!schema || schema === true) return 'unknown';
  const child = s => schemaToTs(s, names, depth);
  if (schema.nullable) return `(${child({ ...schema, nullable: false })}) | null`;
  if (schema.$ref) {
    const { $ref, ...siblings } = schema;
    const key = refKey($ref, 'schemas');
    const symbol = names.get(key) ?? (key && /^\w+$/.test(key) ? 'unknown /* unresolved ' + key + ' */' : 'unknown');
    const constraint = child(siblings);
    return constraint === 'unknown' ? symbol : '(' + symbol + ') & (' + constraint + ')';
  }
  if (schema.const !== undefined) return JSON.stringify(schema.const);
  if (schema.enum?.length) return schema.enum.map(e => JSON.stringify(e)).join(' | ');
  if (Array.isArray(schema.type)) return schema.type.map(type => child({ ...schema, type })).join(' | ') || 'never';
  for (const key of ['oneOf', 'anyOf', 'allOf']) {
    if (!schema[key]?.length) continue;
    const parts = schema[key].map(s => `(${child(s)})`);
    const composed = parts.join(key === 'allOf' ? ' & ' : ' | ');
    const rest = { ...schema };
    delete rest[key];
    return rest.properties || rest.allOf || rest.oneOf || rest.anyOf
      ? `(${composed}) & (${child(rest)})` : composed;
  }
  switch (schema.type) {
    case 'string': return schema.format === 'binary' ? 'Blob' : 'string';
    case 'boolean': case 'null': return schema.type;
    case 'number': case 'integer': return 'number';
    case 'array': return `Array<${child(schema.items)}>`;
    case 'object':
    case undefined: {
      if (schema.properties && Object.keys(schema.properties).length) {
        const indent = '  '.repeat(depth);
        const required = new Set(schema.required ?? []);
        const props = Object.entries(schema.properties).map(([k, v]) =>
          `${indent}  ${JSON.stringify(k)}${required.has(k) ? '' : '?'}: ${schemaToTs(v, names, depth + 1)};`
        ).join('\n');
        return `{\n${props}\n${indent}}`;
      }
      if (schema.additionalProperties === false) return 'Record<string, never>';
      if (schema.additionalProperties) return `Record<string, ${child(schema.additionalProperties)}>`;
      return schema.type === 'object' ? 'Record<string, unknown>' : 'unknown';
    }
    default: return 'unknown';
  }
}

function mediaEntry(value) {
  const entries = Object.entries(value?.content ?? {});
  const [media, data] = entries.find(([key]) => /^application\/(?:[^;]+\+)?json(?:;|$)/i.test(key)) ?? entries[0] ?? [];
  return { media: media?.toLowerCase().split(';')[0].trim(), schema: data?.schema ?? null };
}

function contentSchema(value) {
  return mediaEntry(value).schema;
}

function responseShape(operation, spec, method, names) {
  if (method === 'head') return { type: 'undefined', binary: false };
  const types = new Set();
  for (const [code, value] of Object.entries(operation.responses ?? {})) {
    if (!/^2(?:\d\d|XX)$/.test(code)) continue;
    const response = component(spec, 'responses', value);
    const { media, schema } = mediaEntry(response);
    if (!response) types.add('unknown');
    else if (code === '204' || code === '205' || !media) types.add('undefined');
    else if (schema?.format === 'binary' || /^(audio|video|image)\//.test(media) || media === 'application/octet-stream') types.add('ArrayBuffer');
    else if (media.startsWith('text/')) types.add('string');
    else types.add(schemaToTs(schema, names));
  }
  return { type: [...types].join(' | ') || 'unknown', binary: types.has('ArrayBuffer') && [...types].every(t => t === 'ArrayBuffer' || t === 'undefined') };
}

function extractBodySchema(operation, spec = {}) {
  return contentSchema(component(spec, 'requestBodies', operation.requestBody));
}

function extractResponseSchema(operation, spec = {}) {
  for (const [code, response] of Object.entries(operation.responses ?? {})) {
    if (!/^2(?:\d\d|XX)$/.test(code)) continue;
    const schema = contentSchema(component(spec, 'responses', response));
    if (schema !== null) return schema;
  }
  return null;
}

function extractParams(operation, pathItem, spec, path) {
  const merged = new Map();
  for (const value of [...(pathItem.parameters ?? []), ...(operation.parameters ?? [])]) {
    const p = component(spec, 'parameters', value);
    if (p?.name && p.in) merged.set(`${p.in}:${p.name}`, p);
  }
  for (const [, name] of path.matchAll(/\{([^{}]+)\}/g)) {
    if (!merged.has('path:' + name)) merged.set('path:' + name, { name, in: 'path', required: true, schema: { type: 'string' } });
  }
  return [...merged.values()];
}

// ── generate curl example ─────────────────────────────────────────────────────

function twilioMessaging(baseUrl) {
  return /^https:\/\/messaging\.twilio\.com(?:\/|$)/i.test(baseUrl);
}

function buildCurlExample(method, path, params, bodySchema, baseUrl, variables) {
  const queryParams = params.filter((p) => p.in === 'query');

  const route = path.replace(/\{([^{}]+)\}/g, (_, name) => '$' + '{' + variables.get(name) + '}');
  let url = baseUrl.replace(/\/+$/, '') + route;

  if (queryParams.length) {
    const qs = queryParams
      .slice(0, 5)
      .map((p) => `${p.name}=<value>`)
      .join('&');
    url += `?${qs}`;
  }

  const lines = [
    `curl -X ${method.toUpperCase()} \\`,
    `  "${url}" \\`,
    twilioMessaging(baseUrl) ? `  --user "$TWILIO_API_KEY_SID:$TWILIO_API_KEY_SECRET" \\` :
    `  -H "Authorization: Bearer $API_TOKEN" \\`,
    `  -H "Content-Type: application/json"`,
  ];

  if (bodySchema && ['post', 'put', 'patch'].includes(method.toLowerCase())) {
    lines[lines.length - 1] += ' \\';
    lines.push(`  -d '{ /* request body */ }'`);
  }

  return lines.join('\n');
}

// ── generate command markdown ─────────────────────────────────────────────────

// Python splits headers on Unicode line breaks before YAML decoding. Escape
// those breaks and characters that YAML cannot accept literally in a scalar.
function metadataValue(value) {
  return JSON.stringify(value, (_, item) => typeof item === 'string' ? item.toWellFormed() : item)
    .replace(/[\u007f-\u009f\u2028\u2029\ufffe\uffff]/g, char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
}

function buildCommandMd(method, path, operation, params, bodySchema, responseSchema, baseUrl, allSchemas) {
  const opId = operation.operationId ?? `${method}-${slugify(path)}`;
  const summary = operation.summary ?? operation.description ?? `${method.toUpperCase()} ${path}`;
  const description = operation.description ?? summary;

  const pathParams = params.filter((p) => p.in === 'path');
  const queryParams = params.filter((p) => p.in === 'query').slice(0, 6);
  const allocate = allocator(['API_TOKEN', 'TWILIO_API_KEY_SID', 'TWILIO_API_KEY_SECRET']);
  const variables = new Map(pathParams.map(p => [p.name, allocate(p.name.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))]));

  const argumentHint = [
    ...pathParams.map((p) => `<${p.name}>`),
    ...queryParams.map((p) => `[--${p.name} <value>]`),
  ]
    .slice(0, 5)
    .join(' ');

  const curlExample = buildCurlExample(method, path, params, bodySchema, baseUrl, variables);

  const respSchemaStr = responseSchema
    ? '```json\n' + JSON.stringify(schemaToJsonExample(responseSchema, allSchemas, 0), null, 2) + '\n```'
    : '_No structured response schema defined._';

  const bodySchemaStr = bodySchema
    ? '```json\n' + JSON.stringify(schemaToJsonExample(bodySchema, allSchemas, 0), null, 2) + '\n```'
    : '';

  const paramTable =
    params.length === 0
      ? ''
      : `\n| Name | In | Required | Description |\n|---|---|---|---|\n` +
        params
          .slice(0, 20)
          .map(
            (p) =>
              `| \`${p.name}\` | ${p.in} | ${p.required ? 'yes' : 'no'} | ${(p.description ?? '').replace(/\|/g, '/')} |`
          )
          .join('\n') +
        '\n';

  return `---
description: ${metadataValue(summary)}
argument-hint: ${metadataValue(argumentHint || '<args>')}
allowed-tools: Bash
---

# ${method.toUpperCase()} ${path}

${description}

## Parameters
${paramTable}
## Request

\`\`\`bash
# Set env vars first:
${twilioMessaging(baseUrl) ? '# Load TWILIO_API_KEY_SID and TWILIO_API_KEY_SECRET from your secret manager.' : '# export API_TOKEN=<your-token>'}
${pathParams.map((p) => `# export ${variables.get(p.name)}='<encoded ${p.name}>'`).join('\n')}

${curlExample}
\`\`\`

${bodySchemaStr ? `## Request Body\n\n${bodySchemaStr}\n` : ''}
## Response

${respSchemaStr}

## Error Handling

- \`400\` — Bad request / validation error. Check param types and required fields.
- \`401\` — Auth failed. Check the configured credentials.
- \`403\` — Forbidden. Check OAuth scopes or API key permissions.
- \`404\` — Resource not found. Verify path params.
- \`429\` — Rate limited. Implement exponential backoff.
- \`500\` / \`503\` — Server error. Retry with backoff; log the request ID from response headers.

## Claude Guidance

When the user invokes this command:
1. Confirm all required path params are available from context or prompt for them.
2. Run the curl command substituting real values.
3. Parse the JSON response and summarize the key fields.
4. Surface any error clearly with the HTTP status and response body.
`;
}

// ── JSON example generator ────────────────────────────────────────────────────

function schemaToJsonExample(schema, allSchemas, depth = 0) {
  if (depth > 4) return '...';
  if (!schema) return null;

  if (schema.$ref) {
    const refName = schema.$ref.split('/').pop();
    const resolved = allSchemas?.[refName];
    if (resolved) return schemaToJsonExample(resolved, allSchemas, depth + 1);
    return { $ref: refName };
  }

  switch (schema.type) {
    case 'string':
      return schema.example ?? schema.enum?.[0] ?? 'string';
    case 'number':
    case 'integer':
      return schema.example ?? 0;
    case 'boolean':
      return schema.example ?? true;
    case 'null':
      return null;
    case 'array':
      return [schemaToJsonExample(schema.items, allSchemas, depth + 1)];
    default:
      if (schema.properties) {
        const obj = {};
        for (const [k, v] of Object.entries(schema.properties).slice(0, 12)) {
          obj[k] = schemaToJsonExample(v, allSchemas, depth + 1);
        }
        return obj;
      }
      if (schema.anyOf || schema.oneOf) {
        return schemaToJsonExample((schema.anyOf ?? schema.oneOf)[0], allSchemas, depth + 1);
      }
      return {};
  }
}

// ── generate TypeScript types ─────────────────────────────────────────────────

// Square ships references in its own documentation syntax. Resolve against this
// document, including the two obsolete names in the May 2026 release.
function squareDescription(text, raw, names, operations) {
  const corrected = raw === 'AdjustLoyaltyPointsResponse'
    ? text.replace(/\) request\.$/, ') response.') : text;
  return corrected.replace(/\[([^\]]+)\]\((entity|api-endpoint|webhook):([^)]+)\)/g,
    (_, label, kind, target) => {
      if (kind === 'entity') {
        const key = target === 'OrderFulfillment' && !names.has(target) ? 'Fulfillment' : target;
        const symbol = names.get(key);
        if (!symbol) return label;
        return '{@link ' + symbol + (label === target ? '' : ' | ' + label) + '}';
      }
      if (kind === 'webhook') return '`' + target + '`';
      const id = target.slice(target.indexOf('-') + 1);
      const key = id === 'SearchScheduledShift' && !operations.has(id) ? 'SearchScheduledShifts' : id;
      return operations.has(key) ? '`' + key + '`' : label;
    });
}

function versionHeader(spec) {
  if (spec.info?.title !== 'Square') return '';
  const header = spec['x-fern-global-headers']?.find(item => item.header === 'Square-Version');
  if (!header) return '';
  const date = /^literal<"(\d{4}-\d{2}-\d{2})">$/.exec(header.type)?.[1];
  if (!date || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid Square-Version declaration');
  }
  return '\n    headers.set(\'Square-Version\', "' + date + '");';
}

function buildTypesTs(spec, apiName) {
  const square = spec.info?.title === 'Square';
  const operations = new Set(Object.values(spec.paths ?? {}).flatMap(path =>
    Object.values(path).map(op => op?.operationId).filter(Boolean)));
  const schemas = Object.entries(spec.components?.schemas ?? {});
  const allocateType = allocator();
  const names = new Map(schemas.map(([name]) => [name, allocateType(name)]));
  const lines = [
    '// Auto-generated by forge-skill-from-openapi',
    `// API: ${slugify(apiName)}`,
    `// Source: ${spec.info?.title ?? apiName} v${spec.info?.version ?? 'unknown'}`.replace(/[\r\n\u2028\u2029]/g, ' '),
    '// DO NOT EDIT — re-run forge to regenerate', '',
  ];
  for (const [raw, schema] of schemas) {
    const text = square ? squareDescription(schema.description ?? '', raw, names, operations) : schema.description;
    const desc = modelDoc(spec.info?.title, raw, text, schema.deprecated, names);
    lines.push(`${desc}export type ${names.get(raw)} = ${schemaToTs(schema, names)};`, '');
  }

  const methods = [];
  const allocateMethod = allocator(['constructor', 'request', 'apiToken', 'baseUrl']);
  for (const [path, pathItem] of Object.entries(spec.paths ?? {})) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete', 'options', 'head']) {
      const op = pathItem[method];
      if (!op) continue;
      const name = allocateMethod(op.operationId ?? `${method}${slugify(path).replace(/-./g, m => m[1].toUpperCase())}`);
      const params = extractParams(op, pathItem, spec, path);
      const alias = (suffix, type) => {
        if (!type) return null;
        const preferred = name + suffix;
        if (type === preferred) return type;
        const symbol = allocateType(preferred);
        lines.push('export type ' + symbol + ' = ' + type + ';', '');
        return symbol;
      };
      const request = ['get', 'head'].includes(method) ? null : component(spec, 'requestBodies', op.requestBody);
      const { media, schema } = mediaEntry(request);
      const response = responseShape(op, spec, method, names);
      const query = params.filter(p => p.in === 'query');
      const required = query.filter(p => p.required).map(p => JSON.stringify(p.name) + ': ' +
        (p.schema ? schemaToTs(p.schema, new Map()) : 'string'));
      const encoding = media === 'multipart/form-data' ? 'multipart'
        : media === 'application/x-www-form-urlencoded' ? 'form' : 'json';
      methods.push({
        name, path, method, encoding, binary: response.binary,
        pathNames: params.filter(p => p.in === 'path').map(p => p.name),
        query: query.length > 0, required,
        bodyRequired: request?.required === true,
        body: alias('Body', request ? schemaToTs(schema, names) : null),
        response: alias('Response', response.type),
      });
    }
  }
  if (lines.length === 5) lines.push('export {};', '');
  return { types: lines.join('\n'), methods };
}

// URL parsers normalize dot segments even after encodeURIComponent.
// Validate only path values. Query fields and bodies have separate semantics.
function pathGuard(expressions, mcp = false) {
  if (!expressions.length) return '';
  const reject = mcp ? "return mcpValidationError('Invalid path parameter.');" : "throw new TypeError('Invalid path parameter.');";
  const check = "part == null || ['', '.', '..'].includes(String(part).trim()) || /\\p{Surrogate}/u.test(String(part))";
  return (mcp ? '      ' : '    ') + 'if ([' + expressions.join(', ') + '].some(part => ' + check + ')) ' + reject + '\n';
}

function renderMethod({ name, path, method, pathNames, query, required, body, bodyRequired, response, encoding, binary }) {
  const allocate = allocator(['query', 'body', 'String', 'TypeError']);
  const placeholders = [...path.matchAll(/\{([^{}]+)\}/g)].map(m => m[1]);
  const order = new Set([...pathNames.filter(k => placeholders.includes(k)), ...placeholders]);
  const args = new Map([...order].map(key => [key, allocate(key)]));
  const parts = [...args.values()].map(arg => arg + ': string');
  if (query) {
    if (required.length) parts.push('query: Query & { ' + required.join('; ') + ' }');
    else parts.push(bodyRequired ? 'query: Query | undefined' : 'query?: Query');
  }
  if (body) parts.push((bodyRequired ? 'body: T.' : 'body?: T.') + body);
  const extra = body || binary ? ', ' + (body ? 'body' : 'undefined') + ", '" + encoding + "'" + (binary ? ', true' : '') : '';
  const segments = path.split(/\{([^{}]+)\}/g).map((s, i) =>
    i % 2 ? `encodeURIComponent(${args.get(s)})` : JSON.stringify(s));
  const url = 'this.baseUrl + ' + segments.filter(segment => segment !== '""').join(' + ');
  const endpoint = query ? `appendQuery(${url}, query)` : url;
  const result = response ? 'T.' + response : 'unknown';
  return [
    `  async ${name}(${parts.join(', ')}): Promise<${result}> {`,
    pathGuard([...args.values()]) + `    return this.request('${method.toUpperCase()}', ${endpoint}${extra});`,
    '  }', '',
  ];
}

function buildClientTs(methods, apiName, baseUrl, spec) {
  const template = readFileSync(new URL('../forge-templates/client.ts.tpl', import.meta.url), 'utf8');
  const twilio = twilioMessaging(baseUrl);
  return tpl(template, {
    credentialHelper: twilio ? readFileSync(new URL('../forge-templates/mcp-twilio-auth.ts.tpl', import.meta.url), 'utf8') + '\n' : '',
    credentialType: twilio ? 'string | { keySid: string; keySecret: string }' : 'string',
    authorization: twilio ? 'twilioAuthorization(this.apiToken)' : "this.apiToken ? 'Bearer ' + this.apiToken : ''",
    validateToken: twilio ? '' : "\n    if (typeof apiToken !== 'string' || /[^!-~]/.test(apiToken)) throw new TypeError('Invalid API token');",
    api: slugify(apiName),
    className: identifier(titlify(apiName).replace(/\s+/g, '')) + 'Client',
    versionHeader: versionHeader(spec),
    defaultBase: /^https:\/\//i.test(baseUrl) ? ' = ' + JSON.stringify(baseUrl) : '',
    methods: methods.flatMap(renderMethod).join('\n'),
  });
}

// ── generate SKILL.md ─────────────────────────────────────────────────────────

function buildSkillMd(spec, apiName, skillName, triggers, commands, baseUrl) {
  const title = spec.info?.title ?? titlify(apiName);
  const version = spec.info?.version ?? 'unknown';
  const subject = [...title.replace(/\s+/g, ' ').trim()].slice(0, 160).join('') || apiName;
  const context = (spec.info?.description ?? '').replace(/\s+/g, ' ').trim();
  const purpose = 'Use when integrating ' + subject + ' or checking endpoint parameters, response types and client methods.';
  const description = (purpose + ' ' + [...context].slice(0, 240).join('')).trim();
  const triggerList = [...new Set(triggers.map(item => item.toWellFormed()).filter(item => /[^\s\u0085\u001c-\u001f]/.test(item)))];
  if (!triggerList.length) triggerList.push(apiName + ' API', 'working with ' + subject);
  const commandList = commands.map((c) => `- \`/${c.slug}\` — ${c.summary}`).join('\n');

  return `---
name: ${metadataValue(skillName)}
description: ${metadataValue(description)}
triggers: ${metadataValue(triggerList)}
version: 1.0.0
forged-from: openapi
api-title: ${metadataValue(title)}
api-version: ${metadataValue(String(version))}
---

# ${title} API Skill

Auto-forged from the ${title} OpenAPI spec (v${version}).

## What this skill provides

- **${commands.length} slash commands** — one per API endpoint, with curl examples and typed guidance
- **\`types.ts\`** — TypeScript types auto-generated from OpenAPI schemas
- **\`client.ts\`** — Typed fetch-based API client (zero deps, Workers-compatible)

## Slash Commands

${commandList || '_No commands generated — spec had no paths._'}

## Usage

\`\`\`ts
import { ${identifier(titlify(apiName).replace(/\s+/g, ''))}Client } from './${skillName}/client.js';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error('Missing ' + name);
  return value;
}
const client = new ${identifier(titlify(apiName).replace(/\s+/g, ''))}Client(${twilioMessaging(baseUrl) ? "{ keySid: required('TWILIO_API_KEY_SID'), keySecret: required('TWILIO_API_KEY_SECRET') }" : `required('${apiName.toUpperCase().replace(/[^A-Z0-9_]/g, '_')}_API_TOKEN')`}${/^https:\/\//i.test(baseUrl) ? '' : ", required('API_BASE_URL')"});
\`\`\`

## Auth pattern

- Use trusted server configuration for HTTPS endpoints. Review the generated destination before supplying credentials.
- Clients reject redirects and omit ambient credentials. Use a service SDK for redirecting downloads.

${twilioMessaging(baseUrl) ? 'Use a Twilio API key SID and secret with HTTP Basic. A string argument is an OAuth access token.' : 'Set `API_TOKEN` before running commands. The examples use `Authorization: Bearer $API_TOKEN`.'}

## Maintenance

- **Re-forge**: \`node ~/.agentskills/bin/forge-skill-from-openapi.mjs <spec-url> <output-dir> --name ${skillName}\`
- **Hand-edit**: add examples, tweak descriptions, add business-context to commands.
- Generate into a fresh directory to review changes. Use \`--overwrite\` only to replace changed files in the new output list. Older commands are retained.

## Source

Generated by forge-skill-from-openapi.
Spec: ${spec.info?.['x-spec-url'] ?? spec.servers?.[0]?.url ?? 'unknown'}
`;
}

// ── MCP server generation helpers ────────────────────────────────────────────

/** OAS schema → Zod expression string */
function mcpField(raw, spec, depth = 0) {
  const schema = component(spec, 'schemas', raw);
  if (!schema || depth > 16) return { json: {}, zod: 'z.unknown()' };
  const { type } = schema;
  if (type === 'array') {
    const item = mcpField(schema.items, spec, depth + 1);
    return { json: { type, items: item.json }, zod: `z.array(${item.zod})` };
  }
  if (type === 'string' && schema.enum?.length && schema.enum.every(v => typeof v === 'string')) {
    return { json: { type, enum: schema.enum }, zod: `z.enum(${JSON.stringify(schema.enum)})` };
  }
  const primitives = new Map([
    ['integer', 'z.number().int()'], ['number', 'z.number()'], ['string', 'z.string()'],
    ['boolean', 'z.boolean()'], ['object', 'z.record(z.unknown())'],
  ]);
  if (primitives.has(type)) return { json: { type }, zod: primitives.get(type) };
  return { json: {}, zod: 'z.unknown()' };
}

// Build both interfaces from one set of wire fields. A root value keeps its
// envelope only in MCP. A genuine inline property named "body" stays inline.
function mcpInput(spec, op, params, method, path, indexed) {
  const request = method === 'get' ? null : component(spec, 'requestBodies', op.requestBody);
  const { media, schema } = mediaEntry(request);
  const fields = new Map();
  function add(key, raw, required, description) {
    if (fields.has(key)) throw new Error('Conflicting MCP parameter ' + key + ' in ' + path);
    const resolved = component(spec, 'schemas', raw);
    const binary = media === 'multipart/form-data' && resolved?.format === 'binary';
    const { json, zod } = binary ? {
      json: { type: 'object', properties: { filename: { type: 'string', minLength: 1 },
        base64: { type: 'string', contentEncoding: 'base64' } }, required: ['filename', 'base64'] },
      zod: 'z.object({ filename: z.string().min(1), base64: z.string().base64() }).strict()',
    } : mcpField(raw, spec);
    fields.set(key, { json: { ...json, description: description || key }, zod, required });
  }
  for (const param of params) {
    if (param.in === 'path' || param.in === 'query') {
      add(param.name, param.schema, param.in === 'path' || param.required, param.description);
    }
  }
  let envelope;
  if (request) {
    const entries = Object.entries(schema?.properties ?? {});
    if (entries.length && entries.every(([key]) => !fields.has(key))) {
      for (const [key, field] of entries) add(key, field, schema.required?.includes(key), field.description);
    } else {
      envelope = 'body';
      while (fields.has(envelope)) envelope = '_' + envelope;
      add(envelope, schema ?? { type: 'object' }, request.required, 'Request body');
    }
  }
  return { fields, envelope, media, request, indexed };
}

function buildZodSchemaStr({ schemaName, input }) {
  const fields = Array.from(input.fields, ([key, field]) =>
    `  ${JSON.stringify(key)}: ${field.zod}.describe(${JSON.stringify(field.json.description)})${field.required ? '' : '.optional()'}`);
  const body = fields.length ? '\n' + fields.join(',\n') + ',\n' : '';
  return `export const ${schemaName} = z.object({${body}}).strict();`;
}

function buildToolDef({ input, method, path, op }) {
  const properties = Object.fromEntries(Array.from(input.fields, ([key, field]) => [key, field.json]));
  const required = [...input.fields].filter(([, field]) => field.required).map(([key]) => key);
  return {
    name: op.operationId ?? `${method}-${slugify(path)}`,
    description: op.summary || op.description || `${method.toUpperCase()} ${path}`,
    inputSchema: { type: 'object', properties, ...(required.length ? { required } : {}) },
  };
}

function twilioBinding(env) {
  return `twilioAuthorization({
    keySid: ${env}.TWILIO_API_KEY_SID,
    keySecret: ${env}.TWILIO_API_KEY_SECRET,
    accessToken: ${env}.TWILIO_ACCESS_TOKEN ?? ${env}.API_KEY,
  })`;
}

function mcpHelpers(ops, baseUrl) {
  const helpers = twilioMessaging(baseUrl) ? ['twilio-auth'] : [];
  if (ops.some(o => o.params.some(p => p.in === 'query') || o.input.media === 'application/x-www-form-urlencoded' || o.input.indexed)) {
    helpers.push('fields');
  }
  if (ops.some(o => o.input.media === 'multipart/form-data')) helpers.push('multipart');
  return helpers.map(name => readFileSync(new URL('../forge-templates/mcp-' + name + '.ts.tpl', import.meta.url), 'utf8')).join('\n');
}

// Classify at generation time. An opaque operation ID cannot hide a DELETE.
function destructiveOperation({ method, op }) {
  const words = op.operationId.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/);
  return method.toLowerCase() === 'delete' ||
    words.some(word => /^(delete|cancel|void|refund|destroy|remove|purge|wipe|drop)$/.test(word));
}

/** Build the CallTool handler branch string for one operation */
function buildHandlerStr(op, baseUrl, harden = false, bindings = 'process.env') {
  const { params, method, path } = op;
  const opId = op.op.operationId ?? `${method}-${slugify(path)}`;
  const { schemaName } = op;

  const pathParams = params.filter((p) => p.in === 'path').map((p) => p.name);
  const queryParams = params.filter((p) => p.in === 'query').map((p) => p.name);
  const { envelope, media, request, indexed } = op.input;
  const queryOnly = indexed && method === 'delete';
  const hasBody = request && !queryOnly;
  const multipart = media === 'multipart/form-data';
  const form = media === 'application/x-www-form-urlencoded' || (indexed && !multipart);
  const contentType = form ? 'application/x-www-form-urlencoded' : media || 'application/json';
  const header = hasBody && !multipart ? "            'Content-Type': " + JSON.stringify(contentType) + ',\n' : '';
  const serialize = multipart ? 'requestParts(bodyPayload ?? {})' : form
    ? 'requestFields(bodyPayload ?? {}, ' + indexed + ')' : 'JSON.stringify(bodyPayload)';

  const isDestructive = harden && destructiveOperation(op);

  // Build path interpolation lines
  const pathReplaceLines = pathParams
    .map((p) => `      url = url.replaceAll(${JSON.stringify('{' + p + '}')}, encodeURIComponent(String(input[${JSON.stringify(p)}])));`)
    .join('\n');

  const omit = queryOnly ? pathParams : [...pathParams, ...queryParams];
  const flat = `      const bodyKeys = new Set<string>(${JSON.stringify(omit)});\n` +
    '      const bodyPayload = Object.fromEntries(Object.entries(input).filter(([k]) => !bodyKeys.has(k)));';
  const bodyPayload = hasBody || queryOnly
    ? envelope ? `      const bodyPayload = input[${JSON.stringify(envelope)}];` : flat
    : '';
  const query = queryOnly ? 'bodyPayload ?? {}' : '{ ' +
    queryParams.map(key => JSON.stringify(key) + ': input[' + JSON.stringify(key) + ']').join(', ') + ' }';
  const qsLines = queryOnly || queryParams.length
    ? `      const qs = requestFields(${query}, ${indexed});\n` +
      "      if (qs.size) url += '?' + qs.toString();"
    : '';

  const destructiveGate = isDestructive
    ? `      if (${bindings}.ALLOW_DESTRUCTIVE !== 'true' &&\n` +
      `          !(${bindings}.DESTRUCTIVE_ALLOWLIST ?? '').split(',').some(id => id.trim() === request.params.name)) {\n` +
      `        return { isError: true, content: [{ type: 'text' as const, text: JSON.stringify({ code: 'DESTRUCTIVE_BLOCKED', message: 'Operation requires explicit permission.' }) }] };\n` +
      `      }\n`
    : '';

  // Hardened argument limits precede validation.
  const argsCheck = harden
    ? `      if (new TextEncoder().encode(JSON.stringify(request.params.arguments ?? {})).byteLength > 65_536) {\n` +
      `        return mcpSizeLimitError('Input', '65536 bytes');\n` +
      `      }\n`
    : '';

  // Keep validation diagnostics out of both transports.
  const zodParse =
    `      const _parsed = ${schemaName}.safeParse(request.params.arguments ?? {});\n` +
    `      if (!_parsed.success) return mcpValidationError('Invalid tool arguments.');\n` +
    `      const input = _parsed.data;`;

  // Both transports use the same bounded JSON decoder, including during body reads.
  const twilio = twilioMessaging(baseUrl);
  const authorization = twilio
    ? (bindings === 'env' ? 'upstreamAuthorization' : 'twilioHeader()')
    : `'Bearer ' + (${bindings}.API_KEY ?? '')`;
  const fetchCall =
    `        return await mcpFetch(() => fetch(url, {\n` +
    `          method: ${JSON.stringify(method.toUpperCase())},\n` +
    `          signal: AbortSignal.timeout(30_000),\n` +
    "          redirect: 'error',\n" +
    "          credentials: 'omit',\n" +
    `          headers: {\n` +
    header +
    `            'Authorization': ${authorization},\n` +
    `          },\n` +
    `          ${hasBody ? `body: ${serialize},` : ''}\n` +
    `        }));\n`;
  const catchBlock = 'return mcpCaughtError(err);';

  const dangerousTag = isDestructive ? `    /** @dangerous */\n` : '';

  return `${dangerousTag}    if (request.params.name === ${JSON.stringify(opId)}) {
${destructiveGate}${argsCheck}${zodParse}
${pathGuard(pathParams.map(key => 'input[' + JSON.stringify(key) + ']'), true)}      let url = ${JSON.stringify(baseUrl + path)};
${pathReplaceLines ? pathReplaceLines + '\n' : ''}${bodyPayload ? bodyPayload + '\n' : ''}${qsLines ? qsLines + '\n' : ''}      try {
${fetchCall}      } catch (err) {
        ${catchBlock}
      }
    }`;
}

/** Render mcp-server/index.ts for stdio transport */
function renderStdioIndexTs(name, ops, baseUrl, harden = false) {
  const zodSchemas = ops.map((op) => buildZodSchemaStr(op)).join('\n\n');
  const toolDefs = ops.map((op) => buildToolDef(op));
  const handlerBranches = ops.map((op) => buildHandlerStr(op, baseUrl, harden)).join('\n\n');

  const responseImport = harden
    ? `import { mcpFetch, mcpCaughtError, mcpValidationError, mcpSizeLimitError } from './mcp-error-response.js';\n`
    : `import { mcpFetch, mcpCaughtError, mcpValidationError } from './mcp-error-response.js';\n`;

  return `// Auto-generated by forge-skill-from-openapi --target=mcp-server --transport=stdio${harden ? ' --harden' : ''}
// API: ${name}
// DO NOT EDIT — re-run forge to regenerate

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
${harden ? "import { createCallBudget } from './rate-limiter.js';\n" : ''}${responseImport}
${mcpHelpers(ops, baseUrl)}
${twilioMessaging(baseUrl) ? `function twilioHeader(): string {
  return ${twilioBinding('process.env')};
}
` : ''}

// ── Zod input schemas (one per operation) ────────────────────────────────────

${zodSchemas}

// ── Server init ──────────────────────────────────────────────────────────────

const server = new Server(
  { name: ${JSON.stringify(name)}, version: '1.0.0' },
  { capabilities: { tools: {} } },
);

// ── ListTools ─────────────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: ${JSON.stringify(toolDefs, null, 2)},
}));

// ── CallTool ──────────────────────────────────────────────────────────────────

${harden ? 'const checkCallBudget = createCallBudget(process.env.MCP_STDIO_CALLS_PER_MINUTE);\n' : ''}server.setRequestHandler(CallToolRequestSchema, async (request) => {
${harden ? '  const limited = checkCallBudget();\n  if (limited) return limited;\n' : ''}${handlerBranches}

  throw new McpError(ErrorCode.InvalidParams, 'Unknown tool');
});

// ── Boot ─────────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('${name} MCP server running on stdio\\n');
}

main().catch(() => {
  process.stderr.write('MCP server startup failed.\\n');
  process.exit(1);
});
`;
}

/** Render mcp-server/index.ts for HTTP transport (CF Workers, raw fetch handler) */
function renderHttpIndexTs(name, ops, baseUrl, harden = false) {
  const zodSchemas = ops.map((op) => buildZodSchemaStr(op)).join('\n\n');
  const toolDefs = ops.map((op) => buildToolDef(op));
  const handlerBranches = ops.map((op) => buildHandlerStr(op, baseUrl, harden, 'env')).join('\n\n');

  const responseImport = harden
    ? `import { mcpFetch, mcpCaughtError, mcpValidationError, mcpSizeLimitError } from './mcp-error-response.js';\n`
    : `import { mcpFetch, mcpCaughtError, mcpValidationError } from './mcp-error-response.js';\n`;

  return `// Auto-generated by forge-skill-from-openapi --target=mcp-server --transport=http${harden ? ' --harden' : ''}
// API: ${name} — CF Workers HTTP transport (StreamableHTTP)
// DO NOT EDIT — re-run forge to regenerate

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
${responseImport}
${mcpHelpers(ops, baseUrl)}

// ── CF Worker env type ────────────────────────────────────────────────────────

interface Env {
  API_KEY?: string;
${twilioMessaging(baseUrl) ? '  TWILIO_API_KEY_SID?: string;\n  TWILIO_API_KEY_SECRET?: string;\n  TWILIO_ACCESS_TOKEN?: string;\n' : ''}  MCP_SECRET?: string;
  ALLOW_DESTRUCTIVE?: string;
  DESTRUCTIVE_ALLOWLIST?: string;
}

// ── Zod input schemas (one per operation) ────────────────────────────────────

${zodSchemas}

// ── MCP server factory (stateless — one per request) ─────────────────────────

function createMcpServer(env: Env${twilioMessaging(baseUrl) ? ', upstreamAuthorization: string' : ''}): Server {
  const server = new Server(
    { name: ${JSON.stringify(name)}, version: '1.0.0' },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: ${JSON.stringify(toolDefs, null, 2)},
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
${handlerBranches}

    throw new McpError(ErrorCode.InvalidParams, 'Unknown tool');
  });

  return server;
}

// ── Fetch handler (CF Workers export default) ─────────────────────────────────

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check (unauthenticated — used by deploy-verifier)
    if (url.pathname === '/health') {
      return Response.json({ status: 'ok', server: ${JSON.stringify(name)}, ts: Date.now() });
    }

    // Only handle /mcp
    if (url.pathname !== '/mcp') {
      return new Response('Not found', { status: 404 });
    }

    const origin = request.headers.get('Origin');
    if (origin !== null && origin !== url.origin) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    const secret = env.MCP_SECRET;
    if (!secret?.trim()${twilioMessaging(baseUrl) ? '' : ' || !env.API_KEY?.trim()'}) {
      return Response.json({ error: 'Service unavailable' }, { status: 503 });
    }
    if (request.headers.get('Authorization') !== 'Bearer ' + secret) {
      return Response.json({ error: 'Unauthorized' }, {
        status: 401, headers: { 'WWW-Authenticate': 'Bearer' },
      });
    }
${twilioMessaging(baseUrl) ? `    let upstreamAuthorization: string;
    try {
      upstreamAuthorization = ${twilioBinding('env').replaceAll('\n', '\n    ')};
    } catch {
      return Response.json({ error: 'Service unavailable' }, { status: 503 });
    }
` : ''}    const server = createMcpServer(env${twilioMessaging(baseUrl) ? ', upstreamAuthorization' : ''});
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    await server.connect(transport);
    return transport.handleRequest(request);
  },
};
`;
}

/** Render mcp-server/package.json */
function renderMcpPackageJson(name, transport) {
  const pkg = {
    name,
    version: '1.0.0',
    type: 'module',
    scripts:
      transport === 'stdio'
        ? { build: 'tsc', dev: 'tsx src/index.ts', start: 'node dist/index.js' }
        : { build: 'tsc', deploy: 'wrangler deploy', dev: 'wrangler dev' },
    dependencies: {
      '@modelcontextprotocol/sdk': transport === 'http' ? '^1.29.0' : '^1.12.0',
      zod: '^3.23.0',
    },
    devDependencies: {
      typescript: '^7.0',
      '@types/node': '^22.0.0',
      ...(transport === 'stdio' ? { tsx: '^4.19.0' } : { wrangler: '^4.0.0' }),
    },
  };
  return JSON.stringify(pkg, null, 2);
}

/** Render mcp-server/tsconfig.json */
function renderMcpTsconfig(transport) {
  const opts =
    transport === 'stdio'
      ? { target: 'ES2022', types: ['node'], module: 'NodeNext', moduleResolution: 'NodeNext', outDir: 'dist', rootDir: 'src', strict: true, esModuleInterop: true, skipLibCheck: true }
      : { target: 'ES2022', module: 'ES2022', moduleResolution: 'bundler', outDir: 'dist', rootDir: 'src', strict: true, esModuleInterop: true, skipLibCheck: true };
  return JSON.stringify({ compilerOptions: opts }, null, 2);
}

/** Render wrangler.toml (HTTP transport only) */
function renderWranglerToml(name, harden, baseUrl) {
  const hardenBindings = harden
    ? '# Configure MCP_RATE_LIMITER and AUDIT_DB only after integrating their handlers.\n'
    : '';

  return `name = "${name}"
main = "src/index.ts"
compatibility_date = "2025-01-01"
compatibility_flags = ["nodejs_compat"]

[vars]
# MCP_SECRET = "set-via-wrangler-secret"
# wrangler secret put MCP_SECRET
${twilioMessaging(baseUrl) ? '# wrangler secret put TWILIO_API_KEY_SID\n# wrangler secret put TWILIO_API_KEY_SECRET' : '# wrangler secret put API_KEY'}
${hardenBindings}`;
}

/** Render mcp-server/README.md */
function renderMcpReadme(name, transport, ops, harden, baseUrl) {
  const twilio = twilioMessaging(baseUrl);
  const toolList = ops
    .map((op) => {
      const opId = op.op.operationId ?? `${op.method}-${slugify(op.path)}`;
      const summary = op.op.summary ?? op.op.description ?? `${op.method.toUpperCase()} ${op.path}`;
      return `- \`${opId}\` — ${summary}`;
    })
    .join('\n');

  const claudeJson =
    transport === 'stdio'
      ? JSON.stringify({ mcpServers: { [name]: { command: 'node', args: ['dist/index.js'], ...(twilio ? {} : { env: { API_KEY: '<your-api-key>' } }) } } }, null, 2)
      : JSON.stringify({ mcpServers: { [name]: { url: `https://${name}.workers.dev/mcp`, headers: { Authorization: 'Bearer <MCP_SECRET>' } } } }, null, 2);

  const setupSteps =
    transport === 'stdio'
      ? `\`\`\`bash
npm install
npm run build
# Register in ~/.claude.json or project .claude.json (see below)
\`\`\``
      : `\`\`\`bash
npm install
${twilio ? 'wrangler secret put TWILIO_API_KEY_SID\nwrangler secret put TWILIO_API_KEY_SECRET' : 'wrangler secret put API_KEY'}
wrangler secret put MCP_SECRET
wrangler deploy
\`\`\``;

  return `# ${name} MCP Server

Auto-generated from OpenAPI spec by \`forge-skill-from-openapi --target=mcp-server\`.
Transport: **${transport}**

## Tools (${ops.length})

${toolList}

## Error handling

- For an unknown name, handle JSON-RPC code -32602 and refresh the tool list before choosing an operation.
- For an advertised tool, inspect the result's error flag before using its content.

## Setup

${setupSteps}

## .claude.json registration

\`\`\`json
${claudeJson}
\`\`\`

## Auth

${twilio ? 'Use `TWILIO_API_KEY_SID` and `TWILIO_API_KEY_SECRET` together for HTTP Basic. Without a pair, use `TWILIO_ACCESS_TOKEN` for OAuth. The legacy `API_KEY` accepts OAuth tokens only.' : 'Set `API_KEY` to the upstream API token.'}
${transport === 'http' ? 'Set `MCP_SECRET` separately to authenticate requests to `/mcp`. Browser requests must use the same origin.\n' : ''}
${harden && transport === 'stdio' ? '## Local call budget\n\n- Set `MCP_STDIO_CALLS_PER_MINUTE` to an integer from 1 to 60000 before launch. Omit it to disable the limit. Invalid values stop startup.\n- All tools share one rolling minute per process. Invalid attempts count. Listing tools and rejected excess calls consume no slots.\n- Check `isError` for `LOCAL_RATE_LIMITED` and wait at least `retryAfterMs` before retrying. The server never replays a blocked call.\n- Restarting resets the window. Coordinate account quotas across processes and follow upstream throttling separately.\n\n' : ''}${harden ? '## Destructive operations\n\nDELETE requests and destructive action names are denied by default. Set `DESTRUCTIVE_ALLOWLIST` to exact comma-separated tool names. Only `ALLOW_DESTRUCTIVE=true` enables all protected tools. Review custom operation names before deployment. This operator setting does not grant user authorization.\n\n## Audit integration\n\nThe generated helpers are inactive until you bind AUDIT_DB, apply migrations/0001_mcp_tool_calls.sql and wrap the validated handler with withAuditLog. Use a registered tool name and opaque actor ID. Never log response bodies. Storage is best effort. Verify actual rows with synthetic calls before relying on audit coverage.\n\n' : ''}## Re-generate

Review a fresh output directory first. Add \`--overwrite\` to replace changed generated files. Older files outside this run are retained.

\`\`\`bash
node ~/.claude/plugins/heymegabyte-agent-skills/bin/forge-skill-from-openapi.mjs \\
  <spec-url> <output-dir> --name ${name} --target mcp-server --transport ${transport}${harden ? ' --harden' : ''}
\`\`\`
`;
}

/** Generate hardening scaffold files (rate-limiter, audit-log, scrub-pii, migration) */
function generateHardeningScaffold(files, mcpDir, name, transport, allOps) {
  const srcDir = join(mcpDir, 'src');
  const migrationsDir = join(mcpDir, 'migrations');

  // ── rate-limiter.ts ───────────────────────────────────────────────────────
  const rateLimiterContent = transport === 'http'
    ? `// src/rate-limiter.ts
// Auto-generated by forge-skill-from-openapi --harden
// Sliding-window DO rate limiter — bind as MCP_RATE_LIMITER in wrangler.toml

export class McpRateLimiter {
  private requests: number[] = [];

  async fetch(req: Request): Promise<Response> {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' ||
        !('windowMs' in body) || typeof body.windowMs !== 'number' || !Number.isSafeInteger(body.windowMs) || body.windowMs < 1 ||
        !('limit' in body) || typeof body.limit !== 'number' || !Number.isSafeInteger(body.limit) || body.limit < 1) {
      return Response.json({ error: 'Invalid rate limit' }, { status: 400 });
    }
    const windowMs = body.windowMs;
    const now = Date.now();
    this.requests = this.requests.filter(t => t > now - windowMs);
    if (this.requests.length >= body.limit) {
      const retryAfter = Math.ceil((this.requests[0] + body.windowMs - now) / 1000);
      return Response.json({ allowed: false, retryAfter }, { status: 429 });
    }
    this.requests.push(now);
    return Response.json({ allowed: true });
  }
}

/** Default rate limits by tool class */
export const TOOL_RATE_LIMITS: Record<string, { windowMs: number; limit: number }> = {
  // read tools — 120 req/min
  _read:       { windowMs: 60_000, limit: 120 },
  // write tools — 30 req/min
  _write:      { windowMs: 60_000, limit: 30 },
  // destructive tools — 5 per 5 min
  _destructive:{ windowMs: 300_000, limit: 5 },
  // default
  _default:    { windowMs: 60_000, limit: 60 },
};

const protectedTools = new Set<string>(${JSON.stringify(allOps.filter(destructiveOperation).map(({ op }) => op.operationId))});

export function getRateLimit(toolName: string): { windowMs: number; limit: number } {
  if (protectedTools.has(toolName)) return TOOL_RATE_LIMITS._destructive;
  if (/^(list_|get_|search_|find_)/.test(toolName)) return TOOL_RATE_LIMITS._read;
  if (/^(create_|update_|patch_|put_)/.test(toolName)) return TOOL_RATE_LIMITS._write;
  return TOOL_RATE_LIMITS._default;
}
`
    : `// Generated by forge-skill-from-openapi --harden for stdio only.
export function createCallBudget(setting: string | undefined, clock = () => performance.now()) {
  if (setting === undefined) return () => undefined;
  const limit = Number(setting);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 60_000 || String(limit) !== setting) {
    throw new Error('MCP_STDIO_CALLS_PER_MINUTE must be an integer from 1 through 60000');
  }

  // The next slot is either unused or holds the oldest admitted attempt.
  const timestamps = new Float64Array(limit).fill(-Infinity);
  let next = 0;
  return () => {
    const now = clock();
    const remaining = timestamps[next]! + 60_000 - now;
    if (remaining > 0) {
      const text = JSON.stringify({
        code: 'LOCAL_RATE_LIMITED', message: 'Local tool call budget exhausted',
        retryAfterMs: Math.ceil(remaining),
      });
      return { isError: true, content: [{ type: 'text' as const, text }] };
    }
    timestamps[next] = now;
    next = (next + 1) % limit;
    return undefined;
  };
}
`;

  files.set(join(srcDir, 'rate-limiter.ts'), rateLimiterContent);

  for (const helper of ['audit-log', 'scrub-pii']) {
    const source = new URL('../forge-templates/mcp-' + helper + '.ts.tpl', import.meta.url);
    files.set(join(srcDir, helper + '.ts'), readFileSync(source, 'utf8'));
  }

  // ── migrations/0001_mcp_tool_calls.sql ────────────────────────────────────
  const migrationContent = `-- Auto-generated by forge-skill-from-openapi --harden
-- MCP tool call audit log table

CREATE TABLE IF NOT EXISTS mcp_tool_calls (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp       TEXT    NOT NULL DEFAULT (datetime('now')),
  tool_name       TEXT    NOT NULL,
  args_sha256     TEXT    NOT NULL,
  response_status TEXT    NOT NULL CHECK(response_status IN ('success','error','rate_limited','auth_denied')),
  latency_ms      INTEGER NOT NULL,
  user_id         TEXT    NOT NULL,
  server_name     TEXT    NOT NULL,
  error_code      TEXT
);

CREATE INDEX IF NOT EXISTS idx_mcp_tool_calls_timestamp ON mcp_tool_calls(timestamp);
CREATE INDEX IF NOT EXISTS idx_mcp_tool_calls_tool      ON mcp_tool_calls(tool_name, timestamp);
CREATE INDEX IF NOT EXISTS idx_mcp_tool_calls_user      ON mcp_tool_calls(user_id, timestamp);
`;

  files.set(join(migrationsDir, '0001_mcp_tool_calls.sql'), migrationContent);
}

/** Main MCP server generator — called when --target=mcp-server */
async function generateMcpServer(specSource, flags, outputDir, allOps, baseUrl, transport, apiName) {
  const files = new Map();
  const mcpDir = join(resolve(process.cwd(), outputDir), 'mcp-server');
  const srcDir = join(mcpDir, 'src');

  const name = flags.name ?? apiName;
  const harden = flags.harden === true;

  const helperSrc = join(dirname(fileURLToPath(import.meta.url)), '..', 'template', 'utils', 'mcp-error-response.ts');
  files.set(join(srcDir, 'mcp-error-response.ts'), await readFile(helperSrc, 'utf8'));
  console.log('   mcp-server/src/mcp-error-response.ts — helper prepared');

  // index.ts
  const indexTs =
    transport === 'http'
      ? renderHttpIndexTs(name, allOps, baseUrl, harden)
      : renderStdioIndexTs(name, allOps, baseUrl, harden);
  files.set(join(srcDir, 'index.ts'), indexTs);
  console.log(`   mcp-server/src/index.ts — ${indexTs.split('\n').length} lines`);

  // package.json
  const pkgJson = renderMcpPackageJson(name, transport);
  files.set(join(mcpDir, 'package.json'), pkgJson);
  console.log(`   mcp-server/package.json`);

  // tsconfig.json
  const tsconfig = renderMcpTsconfig(transport);
  files.set(join(mcpDir, 'tsconfig.json'), tsconfig);
  console.log(`   mcp-server/tsconfig.json`);

  // wrangler.toml (http only)
  if (transport === 'http') {
    const wrangler = renderWranglerToml(name, harden, baseUrl);
    files.set(join(mcpDir, 'wrangler.toml'), wrangler);
    console.log(`   mcp-server/wrangler.toml`);
  }

  // README.md
  const readme = renderMcpReadme(name, transport, allOps, harden, baseUrl);
  files.set(join(mcpDir, 'README.md'), readme);
  console.log(`   mcp-server/README.md`);

  // Hardening scaffold
  if (harden) {
    generateHardeningScaffold(files, mcpDir, name, transport, allOps);
  }

  await saveOutputs(files, resolve(outputDir), specSource, flags.overwrite);
  console.log(`\n🎉 MCP server scaffolded: ${name} (${transport})`);
  console.log(`   Output: ${mcpDir}`);
  console.log(`   Tools: ${allOps.length}`);

  if (harden) {
    console.log(`   Hardening scaffold generated. Rate limiting, audit logging and redaction require integration.`);
    console.log(`   - src/mcp-error-response.ts (correct isError semantics — mcpOk/mcpHttpError/mcpCaughtError/mcpValidationError/mcpSizeLimitError)`);
    console.log(`   - src/rate-limiter.ts (${transport === 'stdio' ? 'optional local call budget' : 'HTTP scaffold'})`);
    console.log(`   - src/audit-log.ts (D1 audit trail)`);
    console.log(`   - src/scrub-pii.ts (secret redaction)`);
    console.log(`   - migrations/0001_mcp_tool_calls.sql`);
    console.log(`   - .strict() on all Zod schemas`);
    console.log(`   - safeParse + mcpValidationError (Zod validation before fetch)`);
    console.log(`   - @dangerous tags on destructive tools`);
    console.log(`   - Resource limits (65,536 argument bytes / 1,048,576 response bytes / 30s timeout)`);
  }

  if (transport === 'stdio') {
    console.log(`\nNext steps:`);
    console.log(`  1. cd ${mcpDir} && npm install && npm run build`);
    console.log(twilioMessaging(baseUrl) ? '  2. Supply TWILIO_API_KEY_SID and TWILIO_API_KEY_SECRET through the parent process' : '  2. Set API_KEY env var for the upstream API');
    console.log(`  3. Add .claude.json registration snippet from README.md`);
    console.log(`  4. Test: npx @modelcontextprotocol/inspector node dist/index.js`);
  } else {
    console.log(`\nNext steps:`);
    console.log(`  1. cd ${mcpDir} && npm install`);
    console.log('  2. Follow the README to provision upstream credentials and MCP_SECRET');
    console.log(`  3. wrangler deploy`);
    console.log(`  4. Add .claude.json registration snippet from README.md`);
  }
}

// ── main ──────────────────────────────────────────────────────────────────────

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length < 2) {
    console.error(
      'Usage: node forge-skill-from-openapi.mjs <openapi-url-or-path> <output-dir> [--name <skill>] [--triggers <t1,t2>] [--base-url <url>] [--target skill|mcp-server] [--transport stdio|http] [--harden] [--overwrite]'
    );
    process.exit(1);
  }

  const { positional, flags } = argumentsFor(argv);
  const [specSource, outputDir] = positional;

  console.log(`\n🔨 forge-skill-from-openapi`);
  console.log(`   spec    : ${specSource}`);
  console.log(`   output  : ${outputDir}`);

  // Load spec
  console.log(`\n📥 Fetching spec...`);
  let spec;
  try {
    spec = await loadSpec(specSource);
  } catch (err) {
    console.error(`❌ Failed to load spec: ${err.message}`);
    process.exit(1);
  }

  if (typeof spec?.openapi !== 'string' || !/^3\.[01]\.\d+$/.test(spec.openapi)) {
    console.error('❌ Expected an OpenAPI 3.0 or 3.1 document.');
    process.exit(1);
  }

  const apiTitle = spec.info?.title ?? 'Unknown API';
  const apiVersion = spec.info?.version ?? '0.0.0';
  console.log(`   api     : ${apiTitle} v${apiVersion}`);

  // Derive names
  const apiName = flags.name ?? slugify(apiTitle);
  if (!apiName || apiName.length > 64) throw new Error('Supply a valid --name of 1 to 64 characters');
  const skillName = apiName;
  const triggerStr = flags.triggers ?? '';
  const triggers = triggerStr ? triggerStr.split(',').map((t) => t.trim()) : [];

  // Resolve base URL
  const baseUrl = flags['base-url'] ?? serverUrl(spec.servers?.[0]);

  // Collect schemas
  const allSchemas = spec.components?.schemas ?? {};

  // Prepare output dirs
  const absOutput = resolve(process.cwd(), outputDir);

  // Count paths
  const paths = pathItems(spec);
  spec.paths = paths;
  const pathCount = Object.keys(paths).length;
  console.log(`\n📋 Found ${pathCount} paths`);

  // ── MCP server target branch ──────────────────────────────────────────────
  const target = flags['target'] ?? 'skill';
  const transport = flags['transport'] ?? 'stdio';
  const unsupported = target === 'mcp-server' ? ['trace', 'head', 'options'] : ['trace'];
  for (const method of unsupported) {
    const count = Object.values(paths).filter(item => Object.hasOwn(item, method)).length;
    if (count) console.warn(`Skipped ${count} unsupported ${method.toUpperCase()} operation(s) for ${target}`);
  }

  if (target === 'mcp-server') {
    console.log(`   target  : mcp-server (${transport} transport)`);
    if (typeof baseUrl !== 'string' || !/^https:\/\/[^/]/i.test(baseUrl) ||
        /[\\?#\s\x00-\x1f\x7f]/.test(baseUrl) || baseUrl.split('/')[2].includes('@') ||
        !URL.canParse(baseUrl)) {
      throw new Error('MCP generation requires an absolute HTTPS base URL without credentials, query or fragment');
    }
    const indexed = new URL(baseUrl).hostname === 'api.stripe.com';
    const allOps = [];
    const allocateSchema = allocator();
    const methods = ['get', 'post', 'put', 'patch', 'delete'];
    const toolNames = new Set();
    for (const item of Object.values(paths)) {
      for (const method of methods) {
        const id = item[method]?.operationId;
        if (id === undefined) continue;
        if (typeof id !== 'string' || !id.trim() || toolNames.has(id)) throw new Error('Invalid or duplicate operationId ' + id);
        toolNames.add(id);
      }
    }
    for (const [path, pathItem] of Object.entries(paths)) {
      for (const method of methods) {
        const operation = pathItem[method];
        if (!operation) continue;
        const fallback = method + '-' + (slugify(path) || 'root');
        let opId = operation.operationId;
        if (opId === undefined) {
          opId = fallback;
          for (let n = 2; toolNames.has(opId); n++) opId = fallback + '-' + n;
          toolNames.add(opId);
        }
        const op = { ...operation, operationId: opId };
        const params = extractParams(op, pathItem, spec, path);
        const schemaName = allocateSchema(titlify(opId).replace(/\s+/g, '')) + 'InputSchema';
        const input = mcpInput(spec, op, params, method, path, indexed);
        allOps.push({ path, method, op, params, schemaName, input });
      }
    }
    await generateMcpServer(specSource, flags, outputDir, allOps, baseUrl.replace(/\/+$/, ''), transport, apiName);
    return;
  }

  // ── Skill target ────────────────────────────────────
  const commandsDir = join(absOutput, 'commands');
  const files = new Map();

  // Generate per-operation command files
  const commands = [];
  const slugs = new Set();
  let opCount = 0;

  for (const [path, pathItem] of Object.entries(paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete', 'options', 'head']) {
      const op = pathItem[method];
      if (!op) continue;

      opCount++;
      const baseSlug = method + '-' + (slugify(path) || 'root');
      let slug = baseSlug;
      for (let suffix = 2; slugs.has(slug); suffix++) slug = baseSlug + '-' + suffix;
      slugs.add(slug);
      const summary = op.summary ?? op.description ?? `${method.toUpperCase()} ${path}`;
      const params = extractParams(op, pathItem, spec, path);
      const bodySchema = ['get', 'head'].includes(method) ? null : extractBodySchema(op, spec);
      const responseSchema = extractResponseSchema(op, spec);

      const mdContent = buildCommandMd(method, path, op, params, bodySchema, responseSchema, baseUrl, allSchemas);
      const filename = `${slug}.md`;
      files.set(join(commandsDir, filename), mdContent);

      commands.push({ slug, summary, method, path });
      process.stdout.write(`.`);
    }
  }

  console.log(`\nPrepared ${opCount} command files`);

  // Generate types.ts
  const { types: typesContent, methods } = buildTypesTs(spec, apiName);
  files.set(join(absOutput, 'types.ts'), typesContent);
  console.log(`   types.ts — ${Object.keys(allSchemas).length} schema types`);

  // Generate client.ts
  const clientContent = buildClientTs(methods, apiName, baseUrl, spec);
  files.set(join(absOutput, 'client.ts'), clientContent);
  console.log(`   client.ts — ${opCount} methods`);

  // Generate SKILL.md
  const skillMd = buildSkillMd(spec, apiName, skillName, triggers, commands, baseUrl);
  files.set(join(absOutput, 'SKILL.md'), skillMd);
  console.log(`   SKILL.md — master skill file`);

  await saveOutputs(files, absOutput, specSource, flags.overwrite);

  // Print summary
  console.log(`\n🎉 Forged skill: ${skillName}`);
  console.log(`   Output: ${absOutput}`);
  console.log(`   Commands: ${opCount}`);
  console.log(`   Types: ${Object.keys(allSchemas).length} schemas`);
  console.log(`\nNext steps:`);
  console.log(`  1. Review generated commands in ${commandsDir}`);
  console.log(`  2. Add auth env var guidance to SKILL.md`);
  console.log(`  3. Hand-edit high-traffic commands with real examples`);
  console.log(`  4. Link the skill in ~/.agentskills/ if not already there`);

  return { opCount, schemaCount: Object.keys(allSchemas).length, outputDir: absOutput };
}

main().catch((err) => {
  console.error(`\n❌ Fatal error: ${err.message}`);
  if (process.env.DEBUG) console.error(err.stack);
  process.exit(1);
});
