#!/usr/bin/env node
// Compare only with the pinned input. Never overwrite tracked files during review.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const digest = '81f697fb0e2eb03239e0e7f224eab87e59e8914603370b1dcfdfdb6c62cdf8de';
if (process.argv.length !== 3) throw Error('Usage: node bin/verify-square-snapshot.mjs <api.json>');
const input = readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(input).digest('hex'), digest, 'Unexpected Square input');
const spec = JSON.parse(input);
const root = mkdtempSync(join(tmpdir(), 'square-replay-'));
try {
  const source = join(root, 'api.json');
  writeFileSync(source, input);
  const output = join(root, 'out');
  const forge = fileURLToPath(new URL('./forge-skill-from-openapi.mjs', import.meta.url));
  execFileSync(process.execPath, [forge, source, output, '--name', 'square']);
  const read = (file) => {
    const generated = readFileSync(join(output, file));
    const tracked = readFileSync(new URL('../skills/square/' + file, import.meta.url));
    assert.ok(generated.equals(tracked), file + ' drifted from pinned Square input');
    return generated.toString('utf8');
  };
  const client = read('client.ts'),
    types = read('types.ts');
  const counts = {
    models: 0,
    descriptions: 0,
    properties: 0,
    nullable: 0,
    operations: 0,
    bodies: 0,
    queries: 0,
  };
  const methods = new Map(
    [...client.matchAll(/^  async (\w+)\((.*)\): Promise</gm)].map(([, name, args]) => [
      name,
      args,
    ]),
  );
  const guide = readFileSync(
    new URL('../skills/square/references/operations.md', import.meta.url),
    'utf8',
  );
  const routes = [...guide.matchAll(/^- `(\w+)` · `([A-Z]+) ([^`]+)`/gm)];
  const byId = new Map(routes.map((row) => [row[1], row.slice(1)]));
  assert.equal(byId.size, routes.length, 'Duplicate operation in the guide');
  for (const [url, path] of Object.entries(spec.paths)) {
    for (const [verb, op] of Object.entries(path)) {
      if (!op.operationId) continue;
      const args = methods.get(op.operationId);
      assert.ok(args !== undefined, op.operationId);
      assert.deepEqual(byId.get(op.operationId), [op.operationId, verb.toUpperCase(), url]);
      counts.operations++;
      assert.equal(/\bbody\??: /.test(args), !!op.requestBody, op.operationId);
      assert.equal(/\bbody: /.test(args), !!op.requestBody?.required, op.operationId);
      if (op.requestBody?.required) counts.bodies++;
      for (const param of [...(path.parameters ?? []), ...(op.parameters ?? [])]) {
        if (param.in !== 'query' || !param.required) continue;
        assert.ok(
          args.includes('query: Query &') && args.includes(JSON.stringify(param.name) + ': '),
          op.operationId,
        );
        counts.queries++;
      }
    }
  }
  assert.equal(methods.size, counts.operations);
  assert.equal(routes.length, counts.operations);
  const models = new Map(
    [
      ...types.matchAll(
        /^(?:\/\*\* ([\s\S]*?) \*\/\n)?export type (\w+) = ([\s\S]*?);\n(?=\n|$)/gm,
      ),
    ].map(([, doc, key, body]) => [key, { doc, body }]),
  );
  for (const [name, schema] of Object.entries(spec.components.schemas)) {
    const model = models.get(name);
    assert.ok(model, name);
    counts.models++;
    assert.equal(Boolean(model.doc), Boolean(schema.description), name);
    if (model.doc) counts.descriptions++;
    const fields = new Map(
      [...model.body.matchAll(/^  ("[^"]+")(\??): (.*);$/gm)].map(([, field, optional, type]) => [
        JSON.parse(field),
        { optional, type },
      ]),
    );
    for (const [key, prop] of Object.entries(schema.properties ?? {})) {
      const label = name + '.' + key;
      const field = fields.get(key);
      assert.ok(field, label);
      assert.equal(!field.optional, schema.required?.includes(key) ?? false, label);
      assert.equal(field.type.endsWith(' | null'), !!prop.nullable, label);
      counts.properties++;
      if (prop.nullable) counts.nullable++;
    }
  }
  console.log(JSON.stringify(counts));
} finally {
  rmSync(root, { recursive: true, force: true });
}
