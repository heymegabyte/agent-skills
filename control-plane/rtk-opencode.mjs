import { spawn } from 'node:child_process';
import { basename, isAbsolute, resolve as resolvePath } from 'node:path';

// Opt-in OpenCode 1.x adapter. OpenCode already executed and authorized the
// command when this hook runs. Keep the rest of its result object intact.
const MAX_BYTES = 512 * 1024;
const DEGRADED_REASONS = new Map([
  [21, 'invalid-utf8'], [22, 'filter-exit'], [23, 'filter-stderr'], [24, 'filter-timeout'],
  [25, 'filter-spawn'], [26, 'storage-unavailable'], [27, 'invalid-reference'],
]);
const PASS_THROUGH = new Map([[10, 'unqualified'], [11, 'raw'], [12, 'unchanged'], [13, 'disabled'], [14, 'exact']]);

function commandFamily(command) {
  if (typeof command !== 'string' || /[|;&<>\n]/.test(command)) return 'other';
  const match = /^(?:(?:pnpm exec|npx|bunx|mise exec --) )?(wrangler|nx|storybook|openspec|mise|git|gh|pnpm|npm|tsc|eslint|vitest|jest|playwright|rg|sed|tail|wc)(?= |$)/.exec(command);
  return match?.[1] ?? 'other';
}

function previewResult(bytes, store) {
  let output;
  try {
    output = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return { classification: 'degraded', reason: 'invalid-utf8' };
  }
  const footer = /\n\nRecovery store: ([^\r\n]+)\n\nRaw output artifact: [a-f0-9]{32}\n$/.exec(output);
  if (footer && !output.includes('\0') && output.slice(0, footer.index).trim()) {
    try {
      if (JSON.parse(footer[1]) === resolvePath(store)) {
        return { classification: 'filtered', output };
      }
    } catch {
      // Invalid store JSON cannot identify the retained output.
    }
  }
  return { classification: 'degraded', reason: 'invalid-reference' };
}

function project({ python, script, binary, store }, command, raw) {
  return new Promise((resolve) => {
    const flags = basename(script) === 'rtk-present.py' ? ['-I', '-B'] : [];
    const child = spawn(python, [...flags, script, '--rtk', binary, '--store', store, '--', command], {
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
    child.on('error', () => resolve({ classification: 'degraded', reason: 'bridge-spawn' }));
    child.on('close', (code) => resolve(
      code === 0 && size <= MAX_BYTES
        ? previewResult(Buffer.concat(chunks), store)
        : {
            classification: PASS_THROUGH.get(code) ?? 'degraded',
            reason: PASS_THROUGH.has(code) ? undefined : DEGRADED_REASONS.get(code) ?? 'bridge-failed',
          },
    ));
    child.stdin.end(raw);
  });
}

export function shellOutputHooks(paths, { receipts = false } = {}) {
  const required = [paths?.python, paths?.script, paths?.binary, paths?.store];
  if (!required.every(path => typeof path === 'string' && !path.includes('\0') && isAbsolute(path))) return {};
  return {
    'tool.execute.after': async (input, output) => {
      if (input.tool !== 'bash' || typeof output.output !== 'string') return;
      const command = input.args?.command;
      const rawBytes = Buffer.byteLength(output.output);
      const started = performance.now();
      const record = (classification, reason) => {
        if (!receipts && process.env.EMDASH_RTK_RECEIPTS !== '1') return;
        output.metadata = {
          ...output.metadata,
          emdashRtk: {
            classification,
            ...(reason ? { degradationReason: reason } : {}),
            commandFamily: commandFamily(command),
            rawBytes,
            presentedBytes: Buffer.byteLength(output.output),
            presentationMs: Math.round(performance.now() - started),
          },
        };
      };
      if (output.metadata?.emdashRtk) return;
      if (process.env.RTK_DISABLED === '1') return record('disabled');
      if (output.metadata?.exit !== 0 || output.metadata.truncated !== false || rawBytes > MAX_BYTES) {
        return record('raw');
      }
      if (typeof command !== 'string' || command.length > 4096 || command.includes('\0')) {
        return record('unqualified');
      }
      try {
        const result = await project(paths, command, output.output);
        if (result.classification === 'filtered') {
          if (!result.output || Buffer.byteLength(result.output) >= rawBytes) return record('degraded');
          output.output = result.output;
        }
        record(result.classification, result.reason);
      } catch {
        record('degraded');
      }
    },
  };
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
    return shellOutputHooks(paths);
  },
};
