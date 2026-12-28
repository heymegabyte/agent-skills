// Installed JavaScript consumers cannot rely on automatic TypeScript stripping.
import { sep } from 'node:path';
import { registerPluginModules } from './plugin-typescript.mjs';

const hooks = import.meta.filename.split(sep).includes('node_modules')
  ? registerPluginModules(import.meta.url, ['../cli-entrypoint.ts'])
  : undefined;
const guard = await import('../cli-entrypoint.ts').finally(() => hooks?.deregister());
export const { isCliEntrypoint } = guard;
