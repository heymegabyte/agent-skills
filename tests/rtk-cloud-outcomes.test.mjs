import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('cloud receipt outcomes and private preview journal', () => {
  execFileSync('python3', ['-B', '-m', 'unittest', 'tests.test_rtk_cloud_outcomes'], {
    cwd: fileURLToPath(new URL('../control-plane/', import.meta.url)),
    stdio: 'pipe',
    timeout: 30000,
  });
});
