import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


BIN = Path(__file__).resolve().parents[2] / 'bin'
SERVER = os.environ.get('CONTEXT_CANARY_SERVER')


class ContextEvidenceTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix='context-evidence-test-')
        self.addCleanup(temporary.cleanup)
        self.workspace = Path(temporary.name).resolve()

    def test_unavailable_context_reports_bounded_tail_and_original_exit(self):
        result = subprocess.run([
            sys.executable, BIN / 'context-evidence.py', '--workspace', self.workspace,
            '--server', self.workspace / 'unavailable.mjs', '--query', 'lastmarker',
            '--query', 'startmarker',
            '--run', sys.executable, '-c', 'print("startmarker" + "x" * 9000 + "lastmarker"); raise SystemExit(7)',
        ], capture_output=True, timeout=45)
        self.assertEqual(result.returncode, 7, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report['route'], 'bounded_read')
        self.assertIn('lastmarker', report['excerpt'])
        self.assertNotIn('startmarker', report['excerpt'])
        self.assertLessEqual(len(report['excerpt']), 4096)
        event = json.loads((self.workspace / '.ruflo' / 'fallbacks.jsonl').read_text())
        self.assertEqual(event['banner'], result.stderr.decode().strip())

    @unittest.skipUnless(SERVER, 'requires the pinned Context Mode server')
    def test_native_artifact_and_graph_runner_return_compact_evidence(self):
        payload = 'contextstartmarker\n' + 'routine log entry\n' * 1100 + 'contextfailuremarker\n'
        (self.workspace / 'build.log').write_text(payload)
        direct = subprocess.run([
            sys.executable, BIN / 'context-evidence.py', '--workspace', self.workspace,
            '--server', SERVER, '--query', 'contextfailuremarker', '--query', 'contextstartmarker',
            '--query', 'contextfailuremarker', '--file', 'build.log',
        ], capture_output=True, timeout=45)
        self.assertEqual(direct.returncode, 0, direct.stderr)
        evidence = json.loads(direct.stdout)
        self.assertEqual(evidence['route'], 'context_mode', direct.stderr)
        matches = evidence['matches']
        self.assertEqual([match['query'] for match in matches], ['contextfailuremarker', 'contextstartmarker'])
        for match in matches:
            self.assertIn(match['query'], match['excerpt'])
            self.assertLessEqual(len(match['excerpt']), 2048)

        def git(*args):
            return subprocess.check_output(['git', *args], cwd=self.workspace)

        git('init', '-q')
        (self.workspace / 'noisy.test.mjs').write_text(
            'import test from "node:test";\n'
            'test("fixture", () => { console.log("routine test line\\n".repeat(800));'
            ' console.log("contextfailuremarker"); });\n'
        )
        (self.workspace / 'package.json').write_text(json.dumps({'scripts': {'verify': 'node --test'}}))
        git('add', '.')
        git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture')
        plan = {'testPlan': {'worktree': {'commit': git('rev-parse', 'HEAD').decode().strip(),
                                        'worktreeRoot': str(self.workspace)}, 'directTests': ['noisy.test.mjs']}}
        run = subprocess.run([
            sys.executable, BIN / 'context-graph-test-run.py', '--workspace', self.workspace,
            '--context-mode-server', SERVER, '--broader-script', 'verify', '--log-query', 'contextfailuremarker',
        ], input=json.dumps(plan).encode(), capture_output=True, timeout=60)
        self.assertEqual(run.returncode, 0, run.stderr)
        receipt = json.loads(run.stdout)
        self.addCleanup(shutil.rmtree, receipt['logs'])
        self.assertEqual(receipt['statuses'], {'targeted': 0})
        log = receipt['evidence']['targeted']
        self.assertEqual(log['route'], 'context_mode', run.stderr)
        self.assertIn('contextfailuremarker', log['excerpt'])
        self.assertGreater(log['bytes'], 4096)
