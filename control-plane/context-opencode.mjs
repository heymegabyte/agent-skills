import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';

const postToolUse = 'tool.execute.after';

export default {
  id: 'emdash-context-mode',
  async server(input, options) {
    const path = process.env.EMDASH_CONTEXT_OPENCODE_PLUGIN;
    if (!path || !isAbsolute(path)) {
      throw new Error('An absolute staged Context Mode plugin path is required');
    }
    const { default: plugin } = await import(pathToFileURL(path).href);
    const hooks = await plugin.server(input, options);
    const after = hooks[postToolUse];
    if (typeof after !== 'function') {
      throw new Error('Staged Context Mode plugin has no OpenCode post-tool hook');
    }
    return {
      ...hooks,
      [postToolUse](event, output) {
        if (event.tool === 'bash' && !output.isError && output.metadata?.exit === 0) return;
        return after.call(hooks, event, output);
      },
    };
  },
};
