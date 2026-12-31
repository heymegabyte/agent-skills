import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("closeout", ROOT / "bin/prompt-closeout.py")
app = importlib.util.module_from_spec(spec)
spec.loader.exec_module(app)


class StopReview(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.repo = self.root / "repo"
        self.repo.mkdir()
        self.state = self.root / "state"
        self.git("init", "-q")
        self.git("commit", "-q", "--allow-empty", "-m", "init")
        self.source = self.repo / "-secret path $(touch INJECTED).tsx"
        self.source.write_text("const a = <div key={Math.random()}/>")

    def git(self, *args):
        subprocess.run(
            ["git", "-c", "user.name=test", "-c", "user.email=test@example.com", *args], cwd=self.repo, check=True
        )

    def run_scan(self, tool=None):
        app.review(self.repo, self.state, tool or app.SEMGREP)
        return json.loads(next(self.state.glob("*.json")).read_text())

    def test_unavailable(self):
        self.assertEqual(self.run_scan("/no/such/tool")["status"], "unavailable")

    def test_scope(self):
        self.git("add", ".")
        self.source.write_text("const a = 2")
        receipt = self.run_scan()
        self.assertEqual(receipt["status"], "findings", receipt)
        self.assertNotIn("secret", str(receipt))
        self.assertFalse((self.repo / "INJECTED").exists())
        self.assertEqual(self.run_scan("/no/such/tool"), receipt)
        self.git("commit", "-qm", "first")
        self.source.write_text("const b = <div key={Math.random()}/>")
        self.git("commit", "-qam", "second")
        self.assertEqual(self.run_scan()["status"], "findings")

    def test_untracked_and_symlink(self):
        (self.repo / "external.ts").symlink_to("/etc/passwd")
        result = self.run_scan()
        self.assertEqual(result["status"], "findings", result)
        self.assertEqual(result["files"], 1)
        self.assertTrue(result["partial"])


if __name__ == "__main__":
    unittest.main()
