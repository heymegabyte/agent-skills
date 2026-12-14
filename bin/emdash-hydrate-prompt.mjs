#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { hydrationModules } from './lib/hydration-modules.mjs';

// Node's automatic type stripping excludes installed dependencies.
const allowed = new Set(hydrationModules.map(path => new URL(path, import.meta.url).href));
const hooks = registerHooks({
  load(url, context, nextLoad) {
    if (!allowed.has(url)) return nextLoad(url, context);
    const source = stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), {
      mode: 'strip', sourceUrl: url,
    });
    return { format: 'module', source, shortCircuit: true };
  },
});
try {
  const { main } = await import('./prompt-hydrator.ts');
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  hooks.deregister();
}
