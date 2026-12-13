import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[2]
CALLER = Path('.github/workflows/run-the-loop.yml')
PIN = 'abcde12345' * 4


class ManualCallers(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.script = self.root / 'update-callers.py'
        shutil.copyfile(ROOT / 'control-plane/update-callers.py', self.script)
        (self.root / 'fleet.py').write_text(
            "from pathlib import Path\nAI = Path(__file__).parent\n"
            "def manifest():\n"
            "    return {'projects': [{'repository': 'test/old'}, {'repository': 'test/new'}]}\n"
        )
        self.old = self.root / 'repos/old' / CALLER
        self.old.parent.mkdir(parents=True)
        self.old.write_text("on:\n  schedule:\n    - cron: '2,17,32,47 * * * *'\n")
        self.new = self.root / 'repos/new' / CALLER
        (self.root / 'repos/new').mkdir()

    def generate(self, pin):
        return subprocess.run([sys.executable, '-E', '-S', str(self.script), pin],
                              cwd=self.root, text=True, capture_output=True)

    def test_manual_only(self):
        shared = yaml.load((ROOT / CALLER).read_text(), Loader=yaml.BaseLoader)
        self.assertEqual(set(shared['on']), {'workflow_call'})
        result = self.generate(PIN)
        self.assertEqual(result.returncode, 0, result.stderr)
        for name, path in [('old', self.old), ('new', self.new)]:
            doc = yaml.load(path.read_text(), Loader=yaml.BaseLoader)
            self.assertEqual(set(doc['on']), {'workflow_dispatch'})
            inputs = doc['on']['workflow_dispatch']['inputs']
            self.assertEqual(set(inputs), {'runtime', 'objective'})
            self.assertEqual(inputs['runtime']['options'], ['codex', 'claude', 'deepseek'])
            job = doc['jobs']['loop']
            self.assertEqual(job['uses'], f'heymegabyte/agent-skills/{CALLER}@{PIN}')
            self.assertEqual(job['with']['project'], f'test/{name}')
            self.assertEqual(job['with']['shared-revision'], PIN)
            self.assertLessEqual(set(job['with']), set(shared['on']['workflow_call']['inputs']))
            for key in inputs:
                self.assertIn(f'inputs.{key}', job['with'][key])
        replay = self.generate(PIN)
        self.assertEqual(replay.returncode, 0, replay.stderr)
        self.assertEqual(replay.stdout.count('already pinned'), 2)

    def test_reject_mutable_pin_before_writing(self):
        original = self.old.read_bytes()
        result = self.generate('main')
        self.assertIn('immutable', result.stderr)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.old.read_bytes(), original)
        self.assertFalse(self.new.exists())
