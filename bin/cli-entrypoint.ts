import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

interface ModuleIdentity {
  readonly main?: boolean;
  readonly url: string;
}

export function isCliEntrypoint(meta: ModuleIdentity): boolean {
  if (typeof meta.main === 'boolean') return meta.main;

  // Node 24.0–24.1 lack import.meta.main. Eval and print take data in argv[1].
  const entrypoint = process.argv[1];
  if (!entrypoint || entrypoint === '-' || process.execArgv.some(arg =>
    /^(?:--(?:eval|print)(?:=|$)|-[ep])/.test(arg))) return false;
  try {
    const url = new URL(meta.url);
    if (url.protocol !== 'file:' || url.href.includes('?') || url.href.includes('#')) return false;
    return realpathSync(entrypoint) === realpathSync(fileURLToPath(url));
  } catch {
    return false;
  }
}
