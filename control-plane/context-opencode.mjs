import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';

const evidenceTools = new Set(['ctx_index', 'ctx_search', 'ctx_resume', 'ctx_stats', 'ctx_doctor']);

export function contextEvidenceHooks(hooks) {
  const { tool = {}, 'tool.execute.after': after, ...rest } = hooks;
  return {
    ...rest,
    tool: Object.fromEntries(Object.entries(tool).filter(([name]) => evidenceTools.has(name))),
    'tool.execute.after': async (input, output) => {
      // The existing RTK adapter owns Bash presentation, including raw exceptions.
      if (input.tool !== 'bash') await after?.(input, output);
    },
  };
}

export default {
  id: 'emdash-context-evidence',
  async server(input, options) {
    const plugin = process.env.EMDASH_CONTEXT_OPENCODE_PLUGIN;
    if (!plugin || !isAbsolute(plugin)) return {};
    const module = await import(pathToFileURL(plugin).href);
    const provider = module.server === undefined ? module.default : module;
    if (typeof provider?.server !== 'function') throw new TypeError('Context Mode requires a server hook');
    return contextEvidenceHooks(await provider.server(input, options));
  },
};
