"""Offline fixtures. Every operation opens the ledger anew, including recovery."""

from concurrent.futures import ThreadPoolExecutor
import json
import sys
from pathlib import Path
import sqlite3
import subprocess
import tempfile
import unittest

from dispatch import apply


A = "a" * 40
B = "b" * 40


class JournalTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.db = self.root / "attempts.db"

    def event(self, op, attempt="one", **fields):
        return apply(self.db, dict(op=op, id=attempt, **fields))

    def reserve(self, attempt="one", **overrides):
        fields = dict(issue="issue1", run="run1", task="task1", host="local",
                      paths=["app/view"], base="review", commit=A, checkout="held",
                      retry_of=None, cause_changed=False)
        return self.event("reserve", attempt, **{**fields, **overrides})

    def started(self, attempt="one", **overrides):
        fields = dict(dispatch="d1", host="local", base_ref="review", child_commit=A)
        return self.event("started", attempt, **{**fields, **overrides})

    def settle(self, outcome="succeeded"):
        self.reserve()
        self.started()
        self.event("report", dispatch="d1", outcome=outcome)

    def capture(self, failed=0):
        self.event("capture", dispatch="d1", revision=B, source="report",
                   evidence_id="test-summary-1", passed=7, failed=failed)

    def review(self, **overrides):
        fields = dict(dispatch="d1", checkout="held", revision=B, independently_passed=True)
        return self.event("review", **{**fields, **overrides})

    def test_checkout_and_revision_must_match(self):
        with self.assertRaisesRegex(ValueError, "checkout"):
            self.reserve(checkout="conflict")
        self.settle()
        self.capture()
        for denied in (dict(checkout="conflict"), dict(revision=A), dict(independently_passed=False),
                       dict(dispatch="other")):
            with self.assertRaises(ValueError):
                self.review(**denied)
        self.assertEqual(self.review()["state"], "evidence_matches")

    def test_completed_audit_can_fail_release(self):
        self.settle()
        self.capture(failed=2)
        with self.assertRaisesRegex(ValueError, "acceptance"):
            self.review()

    def test_worker_failure_is_a_conclusion(self):
        self.settle(outcome="failed")
        self.capture()
        with self.assertRaisesRegex(ValueError, "acceptance"):
            self.review()
        with self.assertRaisesRegex(ValueError, "retry_not_proven"):
            self.reserve("two", retry_of="d1", cause_changed=True)

    def test_actual_child_git_revision(self):
        repo = self.root / "repo"
        repo.mkdir()

        def git(*args):
            return subprocess.check_output(["git", "-c", "user.name=Fixture",
                                            "-c", "user.email=test@example.invalid",
                                            *args], cwd=repo, text=True, stderr=subprocess.PIPE).strip()
        git("init", "-b", "main")
        git("commit", "--allow-empty", "-m", "base")
        default = git("rev-parse", "HEAD")
        git("switch", "-c", "review")
        git("commit", "--allow-empty", "-m", "review")
        desired = git("rev-parse", "HEAD")
        child = self.root / "child"
        git("worktree", "add", "--detach", str(child), "review")
        actual = git("-C", str(child), "rev-parse", "HEAD")
        self.assertNotEqual(default, desired)
        self.reserve(commit=desired)
        self.assertEqual(self.started(child_commit=actual)["state"], "running")
        for i, mismatch in enumerate((dict(child_commit=default), dict(base_ref="main"), dict(host="other"))):
            key = "case" + str(i)
            self.reserve(key, task=key, commit=desired, paths=[key])
            fields = dict(dispatch=key, child_commit=actual)
            result = self.started(key, **{**fields, **mismatch})
            self.assertEqual(result["state"], "placement_mismatch")
            with self.assertRaises(ValueError):
                self.event("report", key, dispatch=key, outcome="succeeded")

    def test_batch_recovery_no_duplicate(self):
        self.reserve()
        self.reserve("two", task="task2", paths=["lib"])
        self.started("two", dispatch="d2")
        self.event("lost", request="r1")
        self.assertEqual(self.event("show")["state"], "unknown")
        with self.assertRaises(ValueError):
            self.reserve("three", task="task3", paths=["app"])
        with self.assertRaises(ValueError):
            self.started(dispatch="d2")
        self.started()
        with self.assertRaises(ValueError):
            self.started()
        self.assertEqual(self.event("show", "two")["state"], "running")
        db = sqlite3.connect(self.db)
        try:
            states = [json.loads(row[0]) for row in db.execute("SELECT record FROM attempts WHERE id='one'")]
            self.assertEqual(len(states), 1)
            self.assertEqual(states[0]["request"], "r1")
            self.assertEqual(states[0]["dispatch"], "d1")
            self.assertNotIn("task1", json.dumps(self.event("show")))
        finally:
            db.close()

    def test_stop_and_cancel_survive_restart(self):
        self.reserve()
        self.started()
        for state in ("stop_unknown", "cancelled"):
            self.event(state, dispatch="d1")
            self.assertEqual(self.event("show")["state"], state)
            with self.assertRaises(ValueError):
                self.reserve("two", retry_of="d1", cause_changed=True)
            with self.assertRaises(ValueError):
                self.reserve("different", task="other", paths=["app/view/component"])
        self.event("exited", dispatch="d1")
        with self.assertRaises(ValueError):
            self.reserve("two", retry_of="d1", cause_changed=True)

    def test_breaker_requires_three_failed_starts(self):
        self.reserve()
        self.event("start_failed", dispatch="d1", process="unverifiable")
        with self.assertRaises(ValueError):
            self.reserve("two", retry_of="d1", cause_changed=True)
        self.event("exited", dispatch="d1")
        for attempt, prior, dispatch in [("two", "d1", "d2"), ("three", "d2", "d3")]:
            self.reserve(attempt, retry_of=prior, cause_changed=True)
            result = self.event("start_failed", attempt, dispatch=dispatch, process="exited")
        self.assertEqual(result["state"], "circuit_broken")
        with self.assertRaisesRegex(ValueError, "retry_limit"):
            self.reserve("four", retry_of="d3", cause_changed=True)

    def test_capture_before_release_and_preserve_unknowns(self):
        self.settle()
        with self.assertRaises(ValueError):
            self.event("release", dispatch="d1", status="released")
        for status, hint in [("source_changed", "without_cursor"),
                             ("transcript_required", "auto_without_cursor"),
                             ("archive_unavailable", "report_or_task")]:
            self.assertIn(hint, self.event("source", status=status, dispatch="d1")["next"])
        self.capture()
        for status in ("release_pending", "release_unknown", "retained"):
            result = self.event("release", dispatch="d1", status=status)
            self.assertEqual(result["release"], status)
            self.assertEqual(result["process"], "live")
        with self.assertRaises(ValueError):
            self.event("release", dispatch="d1", status="released")
        self.assertEqual(self.event("exited", dispatch="d1")["release"], "retained")

    def test_cli_pending_is_not_released_even_at_exit_zero(self):
        self.settle()
        self.capture()
        event = dict(op="release", id="one", dispatch="d1", status="release_pending")
        out = subprocess.run([sys.executable, "-B", str(Path(__file__).with_name("dispatch.py")),
                              "--ledger", str(self.db)], input=json.dumps(event), text=True,
                             capture_output=True, check=True)
        self.assertEqual(json.loads(out.stdout)["next"], "await_reconciliation")
        self.assertEqual(self.event("show")["release"], "release_pending")

    def test_concurrent_reservations_share_one_writer(self):
        def reserve_once(key):
            try:
                return self.reserve(key, task=key)["next"]
            except ValueError as err:
                return str(err)
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(reserve_once, ["writer1", "writer2"]))
        self.assertCountEqual(results, ["start_once_after_preflight", "path_in_use"])

    def test_reject_extra_fields_and_unsafe_paths(self):
        for values in [dict(raw="sensitive"), dict(paths=["../other"]),
                       dict(paths=["/root"]), dict(paths=[".git/config"])]:
            with self.assertRaises(ValueError):
                self.reserve(**values)
        self.assertNotIn(b"sensitive", self.db.read_bytes())
