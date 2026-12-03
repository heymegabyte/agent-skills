import asyncio
import json
import os
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[2] / 'bin' / 'serena-task-rename.py'


class SerenaTaskRename(unittest.TestCase):
    def setUp(self):
        workspace = tempfile.TemporaryDirectory(prefix='serena-fixture-')
        self.addCleanup(workspace.cleanup)
        self.root = Path(workspace.name)
        (self.root / 'module.py').write_text('def old_name():\n    return 1\n')
        (self.root / 'client.py').write_text('from module import old_name\n\nassert old_name() == 1\n')
        (self.root / '.gitignore').write_text('.ruflo/fallbacks.jsonl\n')
        self.git('init', '-q')
        self.git('add', '.')
        self.git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture')
        self.command = [sys.executable, str(SCRIPT), '--workspace', str(self.root),
                        '--base', self.git('rev-parse', 'HEAD').decode().strip(),
                        '--path', 'module.py', '--symbol', 'old_name', '--new-name', 'new_name',
                        '--owned-path', 'module.py']

    def git(self, *args, **kwargs):
        return subprocess.check_output(['git', *args], cwd=self.root, **kwargs)

    def test_runtime_failure_publishes_fallback_without_patch(self):
        result = subprocess.run([*self.command, '--uvx', str(self.root / 'missing-uvx'),
                                 '--check', sys.executable, 'client.py'],
                                capture_output=True, timeout=150)
        self.assertEqual(result.returncode, 75, result.stderr)
        self.assertFalse(result.stdout)
        banner = '[FALLBACK: serena -> codebase_memory_or_rg | Serena could not complete the task-scoped symbol rename]'
        self.assertEqual(result.stderr.decode().strip(), banner)
        event = json.loads((self.root / '.ruflo' / 'fallbacks.jsonl').read_text())
        self.assertEqual(event['banner'], banner)
        self.assertFalse(self.git('status', '--porcelain'))

    @unittest.skipUnless(os.environ.get('SERENA_CANARY_UVX'), 'requires pinned Serena in the uvx cache')
    def test_native_rename_exports_only_owned_changes(self):
        command = [*self.command, '--uvx', os.environ['SERENA_CANARY_UVX']]
        check = ['--check', sys.executable, 'client.py']
        rejected = subprocess.run([*command, *check], capture_output=True, timeout=150)
        self.assertEqual(rejected.returncode, 1, rejected.stderr)
        self.assertIn(b'within task ownership', rejected.stderr)
        self.assertFalse(rejected.stdout)
        command += ['--owned-path', 'client.py']
        fail = subprocess.run([*command, '--check', sys.executable, '-c', 'raise SystemExit(4)'],
                              capture_output=True, timeout=150)
        self.assertEqual(fail.returncode, 1, fail.stderr)
        self.assertIn(b'Validation exited 4'.lower(), fail.stderr.lower())
        self.assertFalse(fail.stdout)
        mutate = subprocess.run([*command, '--check', sys.executable, '-c',
                                 "from pathlib import Path; Path('client.py').write_text('changed')"],
                                capture_output=True, timeout=150)
        self.assertEqual(mutate.returncode, 1, mutate.stderr)
        self.assertIn(b'changed the tracked candidate', mutate.stderr)
        self.assertFalse(mutate.stdout)
        result = subprocess.run([*command, *check], capture_output=True, timeout=150)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(self.git('status', '--porcelain'))
        self.git('apply', '--check', input=result.stdout)
        self.git('apply', input=result.stdout)
        self.assertEqual((self.root / 'module.py').read_text(), 'def new_name():\n    return 1\n')
        self.assertEqual((self.root / 'client.py').read_text(), 'from module import new_name\n\nassert new_name() == 1\n')
        subprocess.run([sys.executable, 'client.py'], cwd=self.root, check=True, timeout=5)

    def test_missing_check_rejects_rename(self):
        result = subprocess.run(self.command, capture_output=True, timeout=10)
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertIn(b'--check', result.stderr)
        self.assertFalse(result.stdout)

    @unittest.skipUnless(os.environ.get('SERENA_CANARY_UVX') and os.environ.get('SERENA_CANARY_TSC'),
                         'requires pinned Serena and a TypeScript compiler')
    def test_signature_patch_checks_callers_before_reporting_success(self):
        (self.root / 'tsconfig.json').write_text('{"compilerOptions":{"strict":true},"include":["**/*.ts"],"exclude":["archived"]}')
        (self.root / 'archived').mkdir()
        (self.root / 'archived' / 'consumer.ts').write_text("import { amount } from '../service';\nexport const total = amount(1);\n")
        definition = self.root / 'service.ts'
        caller = self.root / 'consumer.ts'
        definition.write_text('export function amount(value: number): number { return value; }\n')
        caller.write_text("import { amount } from './service';\nexport const total = amount(1);\n")
        self.git('add', '.')
        self.git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'typescript fixture')
        patch = self.root / 'candidate.patch'
        command = [sys.executable, str(SCRIPT), '--workspace', str(self.root),
                   '--base', self.git('rev-parse', 'HEAD').decode().strip(),
                   '--path', 'service.ts', '--symbol', 'amount', '--signature-patch', str(patch),
                   '--owned-path', 'service.ts', '--owned-path', 'consumer.ts',
                   '--language-server', 'typescript', '--ignore-path', '/archived/',
                   '--uvx', os.environ['SERENA_CANARY_UVX'], '--typecheck',
                   os.environ['SERENA_CANARY_TSC'], '--noEmit', '-p', 'tsconfig.json']
        definition.write_text('export function amount(value: string): number { return Number(value); }\n')
        patch.write_bytes(self.git('diff', 'HEAD', '--', 'service.ts', 'consumer.ts'))
        rejected = subprocess.run(command, capture_output=True, timeout=250)
        self.assertEqual(rejected.returncode, 1, rejected.stderr)
        self.assertIn(b'TS2345', rejected.stderr)
        self.assertFalse(rejected.stdout)
        caller.write_text("import { amount } from './service';\nexport const total = amount('1');\n")
        patch.write_bytes(self.git('diff', 'HEAD', '--', 'service.ts', 'consumer.ts'))
        goal = subprocess.run(command, capture_output=True, timeout=250)
        self.assertEqual(goal.returncode, 0, goal.stderr)
        report = json.loads(goal.stdout)
        self.assertEqual(report['referenceFilesBefore'], ['consumer.ts'])
        self.assertEqual(report['referenceFilesAfter'], ['consumer.ts'])
        self.assertEqual(report['referencesBefore'], 2)
        self.assertEqual(report['referencesAfter'], 2)
        self.assertEqual(report['typecheck'], 'passed')
        tool = runpy.run_path(str(SCRIPT))
        with tempfile.TemporaryDirectory(prefix='serena-scope-') as state:
            root = Path(state).resolve() / 'state'
            tool['configure_scope'](root, ['typescript'], ['/archived/'])
            found = asyncio.run(asyncio.wait_for(tool['call_serena'](
                self.root, root, os.environ['SERENA_CANARY_UVX'], 'find_symbol',
                {'relative_path': '.', 'name_path_pattern': 'total', 'max_matches': 10},
            ), 90))
        symbols = found['structuredContent']['result']
        self.assertIn('consumer.ts', symbols)
        self.assertNotIn('archived/', symbols)
