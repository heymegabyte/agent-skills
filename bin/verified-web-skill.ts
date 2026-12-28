import { createHash } from 'node:crypto';

const website = '7428f04df295baf435a64bdf8aaca353ca24c813f3d6f8d391716f449593a2c5';
const revision = '35cd3fc05c471f9e1afdc343571fd506dbf1d77c';
const maximum = 32 * 1024;

export const editions = Object.freeze({
  'theme-tools': Object.freeze({ source: website, result: website }),
  'json-render-core': Object.freeze({
    source: 'ffe145554a0c5610bd52330a18fca904d64428e4e88d0d5f0809be5c589f75e0',
    result: 'e359c39c12a31ac20ea4643e52016f466b66e7a72a3ad20aa308e3a4e2e186e3',
  }),
  'json-render-react': Object.freeze({
    source: 'c497ecb2c909717c592994aff8bc446105ecf93658ddcb22a32c3051869007bf',
    result: '86ead9b7a348ce90b8936060afefa397fdec12bcde5f1ea84cf566ec1f1a4bac',
  }),
});

function known(name: string): name is keyof typeof editions {
  return Object.hasOwn(editions, name);
}

function sha(bytes: Buffer) {
  return createHash('sha256').update(bytes).digest('hex');
}

function splitOnce(text: string, marker: string): [string, string] {
  const index = text.indexOf(marker);
  if (index < 0 || index !== text.lastIndexOf(marker)) throw new Error('Unexpected section count');
  return [text.slice(0, index), text.slice(index + marker.length)];
}

// Pure text operation for fixture tests. Only the CLI below verifies the two pins.
export function rewriteRenderer(key: 'core' | 'react', raw: string) {
  const [head, original] = splitOnce(raw, '\n---\n');
  const prefix = '---\nname: ' + key + '\n';
  if (!head.startsWith(prefix)) throw new Error('Unexpected metadata');
  let body = original;
  if (key === 'core') {
    const evaluator = '## Experimental Decision-Model Composition\n';
    const schema = '## Defining a Schema\n';
    const [start] = splitOnce(original, evaluator);
    const [before, end] = splitOnce(original, schema);
    if (before.length <= start.length) throw new Error('Unexpected order');
    body = start + schema + end;
  }
  const renamed = '---\nname: json-render-' + key + '\n' + head.slice(prefix.length);
  const notice =
    'Use this guide only for @json-render/' +
    key +
    ' 0.24.0. ' +
    "Use the project's typed catalog and @theme.tools/ui for product components. " +
    'The examples illustrate the upstream API. Validate specs and action inputs locally with the current project schema. ' +
    'Verify each bound action with fixture data. Keep existing provider and permission policies. ' +
    'Do not start a model call, share data or install dependencies on the strength of this skill.';
  const link =
    'https://github.com/vercel-labs/json-render/blob/' + revision + '/skills/' + key + '/SKILL.md';
  const attribution =
    'Reviewed local edition of [the upstream ' +
    key +
    ' skill](' +
    link +
    ').' +
    (key === 'core' ? ' The optional external decision-model evaluator is excluded.' : '');
  return renamed + '\n---\n\n' + notice + '\n\n' + attribution + '\n' + body;
}

async function readInput() {
  if (process.stdin.isTTY) throw new Error('A file or pipe is required');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    if (!Buffer.isBuffer(chunk) || size + chunk.length > maximum) throw new Error('Invalid input');
    size += chunk.length;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

async function main(args: string[]) {
  const [mode, name] = args;
  if (args.length !== 2 || (mode !== 'project' && mode !== 'verify') || !name || !known(name)) {
    throw new Error('Unsupported operation');
  }
  const pins = editions[name];
  const input = await readInput();
  let result = input;
  if (mode === 'project') {
    if (sha(input) !== pins.source) throw new Error('Source drift');
    if (name !== 'theme-tools') {
      const key = name === 'json-render-core' ? 'core' : 'react';
      result = Buffer.from(rewriteRenderer(key, input.toString('utf8')));
    }
  }
  const sha256 = sha(result);
  if (sha256 !== pins.result) throw new Error('Result drift');
  if (mode === 'verify') {
    console.log(JSON.stringify({ name, sha256, bytes: result.length }));
  } else {
    process.stdout.write(result);
  }
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch(() => {
    console.error('Rejected skill input or arguments.');
    process.exitCode = 1;
  });
}
