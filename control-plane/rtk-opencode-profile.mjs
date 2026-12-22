// Install this plugin only on a profile with a single RTK interception owner.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shellOutputHooks } from './rtk-opencode.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const prepare = `
import json, os, shutil, sys
from pathlib import Path
sys.path.insert(0, os.getcwd())
from rtk_artifacts import create_run, prune_runs

binary = shutil.which("rtk")
if not binary:
    raise SystemExit(1)
state = Path.home() / ".local" / "state"
state.mkdir(parents=True, exist_ok=True)
root = state / "emdash-rtk-opencode"
try:
    prune_runs(root)
except OSError:
    pass
directory = create_run(root, int(sys.argv[1]))
print(json.dumps({"python": sys.executable, "binary": os.path.abspath(binary), "store": str(directory)}))
`;

export default {
  id: 'emdash-rtk-profile',
  async server() {
    if (process.env.RTK_DISABLED === '1' || process.env.EMDASH_RTK_PRESENT) return {};
    try {
      const result = spawnSync('python3', ['-I', '-B', '-c', prepare, String(process.pid)], {
        cwd: root, timeout: 3000, encoding: 'utf8', maxBuffer: 8192,
      });
      if (result.status !== 0) return {};
      const paths = JSON.parse(result.stdout);
      return shellOutputHooks({ ...paths, script: join(root, 'rtk-present.py') }, { receipts: true });
    } catch {
      return {};
    }
  },
};
