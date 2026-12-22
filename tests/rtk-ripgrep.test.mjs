import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('native RTK search recovery validates full replay content', () => {
  execFileSync('python3', ['-B', '-m', 'unittest', 'tests.test_rtk_ripgrep'], {
    cwd: fileURLToPath(new URL('../control-plane/', import.meta.url)),
    stdio: 'pipe',
    timeout: 30000,
  });
});
