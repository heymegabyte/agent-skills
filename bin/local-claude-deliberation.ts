import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { validateSchemaInstance } from './validate-schema-instance.ts';
import { parseProviderEnvelope, type ProviderLauncher } from './evidence-gated-deliberation.ts';

/** Read-only inference through the host-approved subscription launcher. */
export function createLocalClaudeDeliberation(options: {
  checkout: string;
  subscriptionLauncher: string;
  timeoutMs?: number;
  jsonSchema?: Record<string, unknown>;
}): ProviderLauncher {
  const timeout = options.timeoutMs ?? 120_000;
  if (!Number.isSafeInteger(timeout) || timeout < 1 || timeout > 2_147_483_647) throw new Error('Claude deliberation requires a positive timeout');
  const launcher = resolve(options.subscriptionLauncher);
  const cwd = resolve(options.checkout);
  const schemaText = options.jsonSchema && JSON.stringify(options.jsonSchema);
  const schema = schemaText && JSON.parse(schemaText);
  return async (family, request) => {
    if (family !== 'claude') throw new Error(`Local Claude deliberation cannot serve ${family}`);
    const stdout = await new Promise<string>((resolveOutput, reject) => {
      const child = execFile(launcher, [
        'claude', '--print', '--output-format', 'json', '--tools', '',
        '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--setting-sources', '',
        '--disable-slash-commands', '--no-chrome', '--no-session-persistence',
        ...(schemaText ? ['--json-schema', schemaText] : []),
      ], { cwd, timeout, encoding: 'buffer', maxBuffer: 4_000_000 }, (error, output) => {
        if (error) reject(new Error(`Local Claude deliberation failed (${error.code ?? 'process error'})`));
        else {
          try {
            resolveOutput(new TextDecoder('utf-8', { fatal: true }).decode(output));
          } catch {
            reject(new Error('Invalid Claude response encoding'));
          }
        }
      });
      child.stdin?.on('error', () => reject(new Error('Claude input failed')));
      child.stdin?.end(request);
    });
    const result = parseProviderEnvelope(stdout) as Record<string, unknown> | null;
    if (result?.type !== 'result' || result.subtype !== 'success' || result.is_error !== false
      || typeof result.session_id !== 'string' || !result.session_id.trim()
      || (schema ? result.structured_output === undefined
        : typeof result.result !== 'string' || !result.result.trim())) {
      throw new Error('Local Claude deliberation did not emit a completed session and response');
    }
    if (schema) {
      try {
        if (validateSchemaInstance(schema, result.structured_output).length) throw new Error();
      } catch {
        throw new Error('Claude response failed structured output validation');
      }
    }
    return {
      launcher: 'approved:local-claude-subscription', sessionId: result.session_id,
      output: schema ? JSON.stringify(result.structured_output) : result.result as string,
    };
  };
}
