import { spawnSync } from 'node:child_process';
import { isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const recover = fileURLToPath(new URL('../control-plane/rtk-recover.py', import.meta.url));

/** Store paths come from the trusted host binding, independently of the manifest. */
export function bindRtkContextEvidence(stores: ReadonlyMap<string, string>): (reference: string) => Buffer | undefined {
  return (reference) => {
    if (typeof reference !== 'string') return undefined;
    const id = /^rtk:([a-f0-9]{32})$/.exec(reference)?.[1];
    if (!id) return undefined;
    const store = stores.get(id);
    if (typeof store !== 'string' || store.includes('\0') || !isAbsolute(store)) return undefined;
    const result = spawnSync('python3', ['-I', '-B', recover, '--store', store, id], {
      timeout: 5_000,
      maxBuffer: 16 * 1024 * 1024,
    });
    return result.status === 0 && !result.error ? result.stdout : undefined;
  };
}
