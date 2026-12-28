import { readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';

// Node's automatic type stripping excludes installed dependencies.
export function registerPluginModules(base, modules) {
  const allowed = new Set(modules.map(path => new URL(path, base).href));
  return registerHooks({
    load(url, context, nextLoad) {
      if (!allowed.has(url)) return nextLoad(url, context);
      const source = stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), {
        mode: 'strip', sourceUrl: url,
      });
      return { format: 'module', source, shortCircuit: true };
    },
  });
}
