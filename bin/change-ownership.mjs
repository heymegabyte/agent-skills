#!/usr/bin/env node
import { registerPluginModules } from './lib/plugin-typescript.mjs';

const hooks = registerPluginModules(import.meta.url, ['change-ownership.ts']);
try {
  await import('./change-ownership.ts');
} finally {
  hooks.deregister();
}
