"""Exercise the installed audit on temporary copies, including deliberate losses."""
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]


class DoctrineTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for name in ("rules", "reference"):
            shutil.copytree(ROOT / name, self.root / name)
        (self.root / "bin").mkdir()
        self.script = self.root / "bin/audit-doctrine.py"
        shutil.copyfile(ROOT / "bin/audit-doctrine.py", self.script)

    def audit(self, *args, status=0):
        result = subprocess.run([sys.executable, "-B", self.script, *args], text=True,
                                capture_output=True, cwd=self.root / "reference", timeout=10)
        self.assertEqual(result.returncode, status, result.stderr + result.stdout[:400])
        self.assertNotIn("Traceback", result.stderr)
        return json.loads(result.stdout) if status != 2 else result.stderr

    def test_history_and_gains(self):
        for name, count in [("30-30-saturated", 29), ("30-30-true-saturated", 30), ("arc-2026-06-18-end", 37)]:
            report = self.audit("--milestone", name, "--gate")
            self.assertEqual(report["historical"]["present"], count)
            self.assertEqual(len(report["entries"]), report["historical"]["total"])
            gained = [r["id"] for r in report["entries"] if r["transition"] == "GAINED"]
            self.assertEqual(gained, [3] if count == 29 else [])
            self.assertTrue(all(r["current"] == "present" for r in report["entries"]))

    def test_shared_files_are_scored_separately(self):
        target = self.root / "rules/evals.md"
        target.write_text(target.read_text().replace("Calibrate against periodic human labels", "Updated"))
        rows = {r["id"]: r for r in self.audit("--gate", status=1)["entries"]}
        self.assertEqual(rows[24]["transition"], "DEGRADED")
        self.assertEqual(rows[23]["transition"], "STABLE")
        self.assertEqual(self.audit()["entries"][23]["current"], "partial")

    def test_removal_of_successor_is_lost(self):
        (self.root / "rules/payments.md").unlink()
        rows = self.audit("--gate", status=1)["entries"]
        self.assertEqual(rows[29]["transition"], "LOST")

    def test_metadata_and_examples_do_not_count_as_live_guidance(self):
        target = self.root / "rules/working-backwards.md"
        original = target.read_text()
        for fake in ["---\nname: Write the user-outcome description first\n---\n", "~~~\n" + original + "\n~~~",
                     "<!--\n" + original + "\n-->"]:
            target.write_text(fake)
            self.assertNotEqual(self.audit("--gate", status=1)["entries"][2]["current"], "present")

    def test_tampered_and_missing_inputs_are_rejected(self):
        path = next((self.root / "rules/audit-baselines").glob("arc-*.json"))
        path.write_text(path.read_text().replace('"present": 37', '"present": 36'))
        self.audit("--gate", status=2)
        path.unlink()
        self.audit("--gate", status=2)
        self.audit("--milestone=../outside", status=2)
        self.audit("--save", status=2)

    def test_symlink_is_not_a_retained_document(self):
        target = self.root / "rules/working-backwards.md"
        copy = target.rename(target.with_suffix(".backup"))
        target.symlink_to(copy)
        self.audit("--gate", status=1)


if __name__ == "__main__":
    unittest.main()
