import manifest from './openclaw.plugin.json' with { type: 'json' };

const { id, name, description, configSchema } = manifest;

export default {
  id,
  name,
  description,
  configSchema,
  register() {
    // Fleet sync loads these settings independently of the voicekit-mcp preview tools.
  },
};
