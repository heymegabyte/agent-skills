#!/usr/bin/env node
import { registerPluginModules } from './lib/plugin-typescript.mjs';
import { hydrationModules } from './lib/hydration-modules.mjs';

const hooks = registerPluginModules(import.meta.url, hydrationModules);
try {
  const { main } = await import('./prompt-hydrator.ts');
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  hooks.deregister();
}
