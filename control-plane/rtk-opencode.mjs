import { spawn } from 'node:child_process';
import { isAbsolute } from 'node:path';

// Opt-in OpenCode 1.x adapter. OpenCode already executed and authorized the
// command when this hook runs. Keep the rest of its result object intact.
const MAX_BYTES = 512 * 1024;

function project({ python, script, binary, store }, command, raw) {
  return new Promise((resolve) => {
    const child = spawn(python, [script, '--rtk', binary, '--store', store, '--', command], {
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: 4500,
      killSignal: 'SIGKILL',
    });
    const chunks = [];
    let size = 0;
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BYTES) child.kill('SIGKILL');
      else chunks.push(chunk);
    });
    child.stdin.on('error', () => {});
    child.on('error', () => resolve(null));
    child.on('close', (code) => resolve(code === 0 && size <= MAX_BYTES ? Buffer.concat(chunks).toString('utf8') : null));
    child.stdin.end(raw);
  });
}

export default {
  id: 'emdash-rtk-output',
  async server() {
    const paths = {
      python: process.env.EMDASH_RTK_PYTHON,
      script: process.env.EMDASH_RTK_PRESENT,
      binary: process.env.EMDASH_RTK_BIN,
      store: process.env.EMDASH_RTK_STORE,
    };
    if (!Object.values(paths).every((path) => path && isAbsolute(path))) return {};
    return {
      'tool.execute.after': async (input, output) => {
        if (process.env.RTK_DISABLED === '1' || input.tool !== 'bash') return;
        if (output.metadata?.exit !== 0 || output.metadata.truncated !== false) return;
        const command = input.args?.command;
        if (typeof command !== 'string' || command.length > 4096 || command.includes('\0')) return;
        if (typeof output.output !== 'string' || Buffer.byteLength(output.output) > MAX_BYTES) return;
        try {
          const compact = await project(paths, command, output.output);
          if (compact && Buffer.byteLength(compact) < Buffer.byteLength(output.output)) output.output = compact;
        } catch {
          // Keep the completed shell result when presentation fails.
        }
      },
    };
  },
};
