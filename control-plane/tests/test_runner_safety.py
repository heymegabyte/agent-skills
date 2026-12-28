import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from runner_safety import audit


class RunnerSafetyTests(unittest.TestCase):
    def test_bulk_export_hook_is_reported_then_removed_without_touching_other_values(self):
        with tempfile.TemporaryDirectory() as temp:
            ai = Path(temp)
            runner = ai / "runners/worker-01"
            runner.mkdir(parents=True)
            hook = ai / "hook.sh"
            hook.write_text('infisical export >> "$GITHUB_ENV"\n')
            env = runner / ".env"
            original = f"LANG=en_US.UTF-8\nACTIONS_RUNNER_HOOK_JOB_STARTED={hook}\nOWNER_SETTING=keep\n"
            env.write_text(original)
            self.assertFalse(audit(ai)["ok"])
            self.assertEqual(env.read_text(), original)
            self.assertTrue(audit(ai, True)["ok"])
            self.assertEqual(env.read_text(), "LANG=en_US.UTF-8\nOWNER_SETTING=keep\n")

    def test_unrelated_hook_is_preserved(self):
        with tempfile.TemporaryDirectory() as temp:
            ai = Path(temp)
            runner = ai / "runners/worker-01"
            runner.mkdir(parents=True)
            hook = ai / "hook.sh"
            hook.write_text("echo health-check\n")
            env = runner / ".env"
            original = f"ACTIONS_RUNNER_HOOK_JOB_STARTED={hook}\n"
            env.write_text(original)
            self.assertTrue(audit(ai, True)["ok"])
            self.assertEqual(env.read_text(), original)


class HookIntegrityTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.ai = Path(temp.name)
        self.runner = self.ai / "runners/worker-01"
        self.runner.mkdir(parents=True)
        self.env = self.runner / ".env"

    def test_unreadable_hooks_fail_closed_and_are_not_removed(self):
        for raw in ("missing.sh", '"unfinished', "/missing/hook", "one two"):
            with self.subTest(raw=raw):
                original = f"ACTIONS_RUNNER_HOOK_JOB_COMPLETED={raw}\n"
                self.env.write_text(original)
                self.assertFalse(audit(self.ai, True)["ok"])
                self.assertEqual(self.env.read_text(), original)

    def test_redirected_env_is_never_modified(self):
        hook = self.ai / "leak.sh"
        hook.write_text("infisical export >> $GITHUB_ENV")
        other = self.ai / "other"
        original = f"ACTIONS_RUNNER_HOOK_JOB_STARTED={hook}\n"
        other.write_text(original)
        self.env.symlink_to(other)
        self.assertFalse(audit(self.ai, True)["ok"])
        self.assertEqual(other.read_text(), original)

    def test_cleanup_preserves_line_endings_and_does_not_print_values(self):
        hook = self.ai / "hook.sh"
        hook.write_text("infisical   export >> $GITHUB_ENV")
        self.env.write_bytes(f"LANG=C\r\nACTIONS_RUNNER_HOOK_JOB_STARTED={hook}\r\nUNRELATED=private-marker".encode())
        report = audit(self.ai, True)
        self.assertTrue(report["ok"])
        self.assertNotIn("private-marker", str(report))
        self.assertEqual(self.env.read_bytes(), b"LANG=C\r\nUNRELATED=private-marker")
        self.assertEqual(self.env.stat().st_mode & 0o777, 0o600)


if __name__ == "__main__":
    unittest.main()
