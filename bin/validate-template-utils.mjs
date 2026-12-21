#!/usr/bin/env node
/**
 * Inspect the source checkout using the bundled Babel parser.
 * node bin/validate-template-utils.mjs [--ci]
 * Report mode prints violations. CI fails on errors. Neither mode runs tests.
 * See reference/template-utility-conventions.md.
 */
import { parse } from '@babel/parser';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

function parseFile(file, source) {
  try {
    return parse(source, { sourceType: 'module', plugins: ['typescript'], createImportExpressions: true });
  } catch (error) {
    throw new Error(file + ': ' + error.message, { cause: error });
  }
}

function visit(node, handle) {
  if (!node?.type || handle(node) === false) return;
  for (const child of Object.values(node)) {
    if (Array.isArray(child)) {
      for (const item of child) visit(item, handle);
    } else if (child?.type) visit(child, handle);
  }
}

function called(body, names) {
  let found = false;
  visit(body, node => {
    if (['CallExpression', 'NewExpression'].includes(node.type) && names.has(node.callee.name)) found = true;
    return !found;
  });
  return found;
}

// Require a top-level test registration and a direct call from its callback.
// Mere imports, strings, comments and skipped suites are insufficient.
async function standaloneTests(root) {
  const covered = new Set();
  const directory = join(root, 'tests');
  const files = await readdir(directory).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const file of files.filter(name => /\.test\.(mjs|js|ts)$/.test(name))) {
    const source = await readFile(join(directory, file), 'utf8');
    if (!source.includes('../template/utils/')) continue;
    const { program } = parseFile(file, source);
    const registrations = new Set();
    const imports = new Map();
    for (const node of program.body) {
      if (node.type !== 'ImportDeclaration' || node.importKind === 'type') continue;
      const target = node.source.value;
      for (const spec of node.specifiers) {
        if (spec.importKind === 'type') continue;
        if (target === 'node:test' && (spec.type === 'ImportDefaultSpecifier' || ['it', 'test'].includes(spec.imported?.name))) {
          registrations.add(spec.local.name);
        }
        if (/^\.\.\/template\/utils\/[^/]+\.ts$/.test(target) && spec.type === 'ImportSpecifier') {
          imports.set(spec.local.name, target.split('/').at(-1));
        }
      }
    }
    for (const { expression } of program.body) {
      if (expression?.type !== 'CallExpression' || !registrations.has(expression.callee.name)) continue;
      const callback = expression.arguments.at(-1);
      if (!['ArrowFunctionExpression', 'FunctionExpression'].includes(callback?.type)) continue;
      if (expression.arguments.some(arg => arg.type === 'ObjectExpression' &&
        arg.properties.some(prop => ['skip', 'todo'].includes(prop.key?.name ?? prop.key?.value)))) continue;
      for (const [name, target] of imports) {
        if (called(callback.body, new Set([name]))) covered.add(target);
      }
    }
  }
  return covered;
}

function property(node) {
  return node.computed ? node.property?.value : node.property?.name;
}

function vitestMember(node) {
  if (node?.type !== 'MemberExpression' || property(node) !== 'vitest') return false;
  const object = node.object.type === 'TSAsExpression' ? node.object.expression : node.object;
  return object.type === 'MetaProperty' && object.meta.name === 'import' && object.property.name === 'meta';
}

function checkFile(file, { program, comments }, standalone) {
  const violations = [];
  const fail = (id, message, node, level = 'error') =>
    violations.push({ file, id, message, level, line: node?.loc.start.line });
  const doc = (comment, tag) => comment?.type === 'CommentBlock' && comment.value.startsWith('*') &&
    new RegExp('(?:^|\\n)\\s*\\*\\s*@' + tag + '\\s+\\S').test(comment.value);
  if (!doc(comments[0], 'module') || comments[0].start > (program.body[0]?.start ?? 0)) {
    fail('V3', 'Missing file JSDoc @module');
  }

  const aliases = new Set();
  let guarded = false;
  for (const node of program.body) {
    if (node.type === 'VariableDeclaration') {
      for (const declaration of node.declarations) {
        if (vitestMember(declaration.init)) aliases.add(declaration.id.name);
      }
    }
    if (node.type === 'IfStatement' && (vitestMember(node.test) || aliases.has(node.test.name))) {
      if (called(node.consequent, new Set(['it', 'test']))) guarded = true;
    }
    if (node.type === 'ExportNamedDeclaration' &&
        ['FunctionDeclaration', 'VariableDeclaration', 'ClassDeclaration'].includes(node.declaration?.type) &&
        !doc(node.leadingComments?.at(-1), 'example')) {
      fail('V4', 'Missing adjacent JSDoc @example', node);
    }
  }
  if (!guarded && !standalone) fail('V1', 'Missing guarded Vitest case or standalone Node test');

  visit(program, node => {
    if (['ImportDeclaration', 'ImportExpression', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) &&
        (node.source || node.type === 'ImportExpression')) {
      const specifier = node.source?.value;
      if (/^zod(?:\/|$)/.test(specifier)) fail('V2', 'Zod dependency requires consumer installation', node, 'warn');
      else if (!/^(?:node:|cloudflare:|\.\.?\/)/.test(specifier)) fail('V2', 'Unsupported dependency', node);
    }
    if (['MemberExpression', 'OptionalMemberExpression'].includes(node.type) &&
        node.object.name === 'process' && property(node) === 'env') fail('V5', 'Pass environment bindings explicitly', node);
    if (node.type === 'CallExpression' && node.callee.name === 'require') fail('V6', 'Use ESM imports', node);
    if (node.type === 'ThrowStatement' && node.argument.callee?.name === 'Error') fail('V7', 'Throw a typed error', node);
    if (node.type === 'ExportDefaultDeclaration' || node.specifiers?.some(spec => spec.exported?.name === 'default')) {
      fail('V8', 'Use named exports', node);
    }
  });
  return violations;
}

const contextNames = new Map([
  ['idempotency.ts', 'IdempotencyHonoContextLike'],
  ['deprecation-headers.ts', 'DeprecationHonoContextLike'],
]);

function collectExports(program, file, expected, fail) {
  function add(name, type, node) {
    if (!name) return fail(file, 'Use a named declaration for each public binding', node);
    const alias = name === 'HonoContextLike' ? contextNames.get(file) ?? name : name;
    if (expected.has(alias)) return fail(file, 'Conflicting public export ' + alias, node);
    expected.set(alias, { path: './' + file, name, type });
  }
  for (const node of program.body) {
    if (node.type !== 'ExportNamedDeclaration') continue;
    const declaration = node.declaration;
    if (declaration?.type === 'VariableDeclaration') {
      for (const variable of declaration.declarations) add(variable.id.name, false, variable);
    } else if (declaration) {
      add(declaration.id?.name, node.exportKind === 'type', node);
    } else if (!node.source) {
      for (const spec of node.specifiers) {
        add(spec.exported.name, node.exportKind === 'type' || spec.exportKind === 'type', spec);
      }
    }
  }
}

function checkIndex(source, expected, fail) {
  const { program } = parseFile('index.ts', source);
  for (const node of [...program.directives, ...program.body]) {
    if (node.type !== 'ExportNamedDeclaration' || !node.source || !node.specifiers.length) {
      fail('index.ts', 'Use only explicit named re-exports', node);
      continue;
    }
    for (const spec of node.specifiers) {
      const alias = spec.exported?.name;
      const binding = expected.get(alias);
      const type = node.exportKind === 'type' || spec.exportKind === 'type';
      if (!binding || spec.local?.name !== binding.name || node.source.value !== binding.path || type !== binding.type) {
        fail('index.ts', 'Unexpected re-export ' + (alias ?? spec.type) + ' from ' + node.source.value, spec);
      } else {
        expected.delete(alias);
      }
    }
  }
  for (const [alias, { path, type }] of expected) {
    fail('index.ts', 'Missing ' + (type ? 'type ' : '') + alias + ' from ' + path);
  }
}

export async function scanUtilities(root) {
  const directory = join(root, 'template', 'utils');
  const entries = await readdir(directory);
  const files = entries.filter(name =>
    name.endsWith('.ts') && !/\.(test|spec|d)\.ts$/.test(name) && name !== 'index.ts').sort();
  if (!files.length) throw new Error('No utility files in template/utils');
  const standalone = await standaloneTests(root);
  const violations = [];
  const expected = new Map();
  const fail = (file, message, node) =>
    violations.push({ file, id: 'V9', message, level: 'error', line: node?.loc.start.line });
  for (const file of files) {
    const source = await readFile(join(directory, file), 'utf8');
    const parsed = parseFile(file, source);
    violations.push(...checkFile(file, parsed, standalone.has(file)));
    collectExports(parsed.program, file, expected, fail);
  }
  if (entries.includes('index.ts')) {
    checkIndex(await readFile(join(directory, 'index.ts'), 'utf8'), expected, fail);
  } else {
    fail('index.ts', 'Missing utility entry point');
  }
  return { files, violations };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--ci')) throw new Error('Expected only --ci');
  const { files, violations } = await scanUtilities(join(import.meta.dirname, '..'));
  for (const v of violations) {
    const location = v.line ? v.file + ':' + v.line : v.file;
    console.error('[' + v.id + '] ' + location + ' — ' + v.message);
  }
  const errors = violations.filter(v => v.level === 'error').length;
  console.log('Scanned ' + files.length + ' file(s): ' + errors + ' error(s), ' + (violations.length - errors) + ' warning(s).');
  if (args.includes('--ci') && errors) process.exitCode = 1;
}

if (import.meta.main) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
