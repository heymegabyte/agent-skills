// Node skips native TypeScript stripping in node_modules. Limit the hook to
// the dependency-free validator and remove it before loading any other files.
import { registerPluginModules } from './plugin-typescript.mjs';

const hooks = registerPluginModules(import.meta.url, ['../validate-schema-instance.ts']);
const validator = await import('../validate-schema-instance.ts').finally(() => hooks.deregister());
export const { validateSchemaInstance, isRecordedInstant } = validator;
