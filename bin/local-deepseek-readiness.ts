import { execFile } from 'node:child_process';
import { createProviderReadiness } from './provider-readiness.ts';

/** Opt-in probe for the same LiteLLM route used by isolated OpenCode workers. */
export function createLocalDeepSeekReadiness(options: {
  /** Resolve the worker credential from the host's approved broker at probe time. */
  resolveCredential: () => string | undefined | Promise<string | undefined>;
  curlExecutable: string;
  timeoutMs?: number;
}) {
  const timeout = options.timeoutMs ?? 15_000;
  if (!Number.isSafeInteger(timeout) || timeout < 1 || timeout > 2_147_483_647) {
    throw new Error('DeepSeek readiness requires a timeout from 1 to 2147483647 milliseconds');
  }

  return createProviderReadiness({
    async 'opencode-deepseek'() {
      let credential: string | undefined;
      try {
        credential = await options.resolveCredential();
      } catch {
        throw new Error('DeepSeek readiness credential lookup failed');
      }
      if (typeof credential !== 'string' || !/^[a-zA-Z0-9_./+=-]+$/.test(credential)) {
        throw new Error('DeepSeek readiness requires a usable LiteLLM credential');
      }
      const response = await new Promise<string>((resolve, reject) => {
        const failed = () => reject(new Error('DeepSeek readiness request failed'));
        // Keep the configured transport and trust store without sharing the host's broker environment.
        const env: NodeJS.ProcessEnv = {};
        for (const key of ['PATH', 'CURL_CA_BUNDLE', 'SSL_CERT_FILE', 'SSL_CERT_DIR',
          'https_proxy', 'HTTPS_PROXY', 'all_proxy', 'ALL_PROXY', 'no_proxy', 'NO_PROXY']) {
          if (process.env[key] !== undefined) env[key] = process.env[key];
        }
        const child = execFile(options.curlExecutable, [
          '--disable', '--config', '-', '--silent', '--proto', '=https',
          '--header', 'Content-Type: application/json',
          '--data', JSON.stringify({
            model: 'deepseek-flash', messages: [{ role: 'user', content: 'Reply OK.' }], max_tokens: 5,
          }),
          '--output', '/dev/null', '--write-out', '%{http_code}\n%header{retry-after}',
          'https://llm.megabyte.space/v1/chat/completions',
        ], { env, timeout, killSignal: 'SIGKILL', encoding: 'utf8', maxBuffer: 4096 }, (error, output) => {
          if (error) failed();
          else resolve(output);
        });
        child.stdin?.on('error', failed);
        child.stdin?.end(`header = "Authorization: Bearer ${credential}"\n`);
      });
      const reply = /^([1-5]\d{2})\n([^\r\n]*)$/.exec(response);
      if (!reply) throw new Error('DeepSeek readiness did not return an HTTP status');
      return { status: Number(reply[1]), retryAfter: reply[2] };
    },
  });
}
