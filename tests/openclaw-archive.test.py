"""Run the actual archive command against isolated copies of October evidence."""

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "control-plane"
FOLDER = Path("research/openclaw-optimization")


class Archive(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        self.command = shutil.copy(ROOT / "verify_research.py", root)
        self.folder = shutil.copytree(ROOT / FOLDER, root / FOLDER)

    def run_check(self, expected=1):
        result = subprocess.run([sys.executable, "-I", self.command], capture_output=True, text=True, timeout=10)
        self.assertEqual(result.returncode, expected)
        self.assertNotIn("PRIVATE_CANARY", result.stdout + result.stderr)
        self.assertNotIn("Traceback", result.stderr)
        if expected:
            self.assertIn("archive mismatch", result.stderr)
        else:
            self.assertIn("No live checks performed", result.stdout)

    def mutate(self, name, changes):
        path = self.folder / name
        raw = path.read_text()
        for change in changes:
            with self.subTest(change=change):
                data = json.loads(raw)
                change(data)
                path.write_text(json.dumps(data))
                self.run_check()

    def test_original_and_reformatted(self):
        self.run_check(0)
        for path in self.folder.glob("*.json"):
            path.write_text(json.dumps(json.loads(path.read_text()), sort_keys=True))
        self.run_check(0)

    def test_missing_incident(self):
        (self.folder / "incident-containment.json").unlink()
        self.run_check()

    def test_containment(self):
        self.mutate(
            "incident-containment.json",
            [
                lambda d: d.update(runsConsidered=22),
                lambda d: d["results"].pop(),
                lambda d: d["results"][1].update(runId=d["results"][2]["runId"]),
                lambda d: d["results"][1].update(logsDeleted=1),
                lambda d: d["results"][0].update(unmaskedSensitiveEnvHeaders=0),
                lambda d: d["results"][1]["exposedNames"].append("PRIVATE_CANARY"),
                lambda d: d["results"][0].update(runId="12345678901"),
            ],
        )

    def test_rollout(self):
        self.mutate(
            "live-validation.json",
            [
                lambda d: d["checks"].pop(),
                lambda d: d["checks"][0].update(conclusion="failure"),
                lambda d: d["checks"][0].update(unmaskedSensitiveEnvHeaders=False),
                lambda d: d["checks"][1].update(unchangedCommit=False),
                lambda d: d.update(finalCapturedAdapterSha256="a" * 64),
            ],
        )

    def test_rotation(self):
        self.mutate("_evidence.json", [lambda d: d["validation"].update(accountRotation="complete")])

    def test_narrative(self):
        for name, phrase in [
            ("VALIDATION.md", "rotation remains outstanding"),
            ("VALIDATION.md", "38003657648"),
            ("VALIDATION.md", "projectsites.dev / Codex"),
            ("VALIDATION.md", "6 runs had unavailable logs"),
            ("VALIDATION.md", "zero unmasked sensitive environment headers"),
            ("_ideas.md", "99 recent completed runs"),
        ]:
            with self.subTest(phrase=phrase):
                path = self.folder / name
                raw = path.read_text()
                self.assertIn(phrase, raw)
                path.write_text(raw.replace(phrase, "PRIVATE_CANARY"))
                self.run_check()
                path.write_text(raw)

    def test_duplicate_keys_and_nonfinite_values(self):
        for path in self.folder.glob("*.json"):
            raw = path.read_text()
            for insert in (
                '"PRIVATE_CANARY":1,"PRIVATE_CANARY":2,',
                '"PRIVATE_CANARY":NaN,',
                '"PRIVATE_CANARY":1e999,',
            ):
                with self.subTest(file=path.name, insert=insert):
                    path.write_text(raw.replace("{", "{" + insert, 1))
                    self.run_check()
                    path.write_text(raw)


if __name__ == "__main__":
    unittest.main()
