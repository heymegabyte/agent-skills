import { execFileSync } from 'node:child_process';
import { test } from 'node:test';

test('runner preparation and registration share verified release contents offline', () => {
  execFileSync(
    'python3',
    ['-B', '-m', 'unittest', 'discover', '-s', 'control-plane/tests', '-p', 'test_runner_*.py'],
    {
      cwd: new URL('../', import.meta.url),
      timeout: 30000,
    },
  );
});
