import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
PROJECT = "owner/app"
REV = "a" * 40
START = "2026-01-01T00:00:00Z"


class FinalizeTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.output = self.root / "out"
        self.output.mkdir()
        self.record = self.output / "run.json"
        self.summary = self.output / "summary.md"
        self.step = self.root / "step.md"
        self.env = {
            "PATH": os.environ["PATH"],
            "HOME": str(self.root),
            "FLEET_OUTPUT": str(self.output),
            "FLEET_PROJECT": PROJECT,
            "FLEET_REVISION": REV,
            "GITHUB_RUN_ID": "73",
            "GITHUB_RUN_ATTEMPT": "2",
            "JOB_RESULT": "success",
            "GITHUB_STEP_SUMMARY": str(self.step),
        }
        self.valid = {
            "schema": 1,
            "project": PROJECT,
            "runId": "owner--app-73-2-42-" + "b" * 32,
            "machine": "local",
            "runner": "test",
            "objective": "Verify changes",
            "sharedWorkflowRevision": REV,
            "startedAt": START,
            "endedAt": "2026-01-01T00:00:04Z",
            "durationSeconds": 4,
            "status": "success",
            "publication": "verified",
            "baseCommit": "c" * 40,
            "resultCommit": REV,
            "observedMain": REV,
            "runtimeExitCode": 0,
            "majorActions": ["Verified changes"],
            "files": ["x"],
            "failures": [],
        }

    def invoke(self):
        return subprocess.run(
            [sys.executable, str(ROOT / "control-plane/finalize.py")],
            env=self.env,
            cwd=self.root,
            text=True,
            capture_output=True,
            timeout=10,
        )

    def verify_failure(self):
        result = self.invoke()
        self.assertNotEqual(result.returncode, 0)
        data = json.loads(self.record.read_bytes())
        self.assertEqual(data["status"], "failure")
        self.assertEqual(data["project"], PROJECT)
        self.assertGreaterEqual(data["durationSeconds"], 0)
        self.assertIn("**failure**", self.summary.read_text())
        self.assertNotIn("STALE", self.summary.read_text())

    def test_missing_record_overrides_stale_summary_and_bad_start(self):
        for stamp in ("invalid", "2030-01-01", "9999-01-01T00:00:00Z"):
            with self.subTest(stamp=stamp):
                self.record.unlink(missing_ok=True)
                self.summary.write_text("STALE")
                (self.output / "started-at").write_text(stamp)
                self.verify_failure()

    def test_corrupt_or_foreign_record_cannot_publish_success(self):
        for change in [
            {"project": "other/app"},
            {"runId": self.valid["runId"].replace("-2-", "-20-")},
            {"sharedWorkflowRevision": "0" * 40},
            {"status": "running"},
            {"completionState": "in_progress"},
            {"publication": "unverified"},
            {"observedMain": "b" * 40},
            {"failures": ["broken"]},
            {"endedAt": "not a time"},
            {"durationSeconds": True},
            {"tests": [{"status": "failed"}]},
            {"runtimeExitCode": 2},
            {"publication": "unchanged"},
            {"majorActions": [], "files": []},
        ]:
            with self.subTest(change=change):
                self.record.write_text(json.dumps(self.valid | change))
                self.summary.write_text("STALE")
                self.verify_failure()
        for raw in (b"{", b'{"status":"success","status":"failure"}', b"[]"):
            with self.subTest(raw=raw):
                self.record.write_bytes(raw)
                self.verify_failure()
                self.assertTrue(any(p.read_bytes() == raw for p in self.output.glob(".rejected-*/run.json")))

    def test_valid_records_restore_summary_once(self):
        for changes in ({}, {"publication": "unchanged", "baseCommit": REV, "files": []}):
            with self.subTest(changes=changes):
                raw = json.dumps(self.valid | changes)
                self.record.write_text(raw)
                self.summary.write_text("STALE")
                self.step.unlink(missing_ok=True)
                for _ in range(2):
                    self.assertEqual(self.invoke().returncode, 0)
                self.assertEqual(self.record.read_text(), raw)
                self.assertIn("**success**", self.summary.read_text())
                self.assertEqual(self.step.read_bytes(), self.summary.read_bytes())

    def test_link_targets_remain_untouched(self):
        foreign = self.root / "original"
        foreign.write_text(json.dumps(self.valid))
        self.record.symlink_to(foreign)
        self.summary.symlink_to(foreign)
        self.verify_failure()
        self.assertEqual(json.loads(foreign.read_text()), self.valid)
        self.assertFalse(self.summary.is_symlink())

    def test_only_current_checkout_can_supply_always_run_tools(self):
        workflow = yaml.safe_load((ROOT / ".github/workflows/run-the-loop.yml").read_text())
        steps = workflow["jobs"]["loop"]["steps"]
        checkout = next(step for step in steps if step.get("uses", "").startswith("actions/checkout@"))
        self.assertEqual(checkout["id"], "shared_checkout")
        for script in ("context-runner-readiness.py", "cost.py"):
            step = next(step for step in steps if script in step.get("run", ""))
            with self.subTest(script=script):
                self.assertIn("steps.shared_checkout.outcome == 'success'", step["if"])
        fallback = next(step for step in steps if "control-plane/finalize.py" in step.get("run", ""))
        self.assertEqual(fallback["env"]["SHARED_CHECKOUT"], "${{ steps.shared_checkout.outcome }}")

    def test_missing_shared_checkout_fails_even_with_success_environment(self):
        workflow = yaml.safe_load((ROOT / ".github/workflows/run-the-loop.yml").read_text())
        steps = workflow["jobs"]["loop"]["steps"]
        command = next(step["run"] for step in steps if "control-plane/finalize.py" in step.get("run", ""))
        stale = self.root / "shared-fleet/control-plane/finalize.py"
        stale.parent.mkdir(parents=True)
        stale.write_text("raise SystemExit(0)")
        target = self.root / "retained"
        target.write_text("original")
        self.record.symlink_to(target)
        self.summary.symlink_to(target)
        result = subprocess.run(
            ["bash", "-eu", "-c", command], cwd=self.root, env=self.env, capture_output=True, timeout=10
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(target.read_text(), "original")
        self.assertEqual(json.loads(self.record.read_text())["status"], "failure")
        self.assertEqual(self.step.read_bytes(), self.summary.read_bytes())


if __name__ == "__main__":
    unittest.main()
