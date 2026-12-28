"""Exercise the timer entrypoint without invoking Git or changing real links."""

import io
import json
import runpy
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import Mock, patch

SCRIPT = Path(__file__).resolve().parents[1] / "control-plane/sync-skills.py"
OLD, NEW = "a" * 40, "b" * 40
PRIVATE = "private-fixture"


class SkillSync(unittest.TestCase):
    def invoke(self, *, branch="main", dirty=False, after=None, fail=None, ahead=False):
        self.calls = []
        fleet = Mock(ROOT=Path("/fixture"), HOME=Path("/home"), AI=Path("/state"))
        fleet.now.return_value = "fixture-time"
        links = Mock()
        links.synchronize.return_value = {"skills": 2}
        state = {"branch": branch, "dirty": dirty, "head": OLD}

        def git(args, cwd, timeout=60):
            self.assertEqual(cwd, fleet.ROOT)
            self.calls.append(args)
            action = args[1]
            if fail == action:
                raise RuntimeError(PRIVATE)
            if action == "branch":
                return state["branch"]
            if action == "status":
                return "?? owner" if state["dirty"] else ""
            if action == "rev-parse":
                return state["head"] if args[-1] == "HEAD" else NEW
            if action == "fetch":
                self.assertEqual(timeout, 120)
                state.update(after or {})
            elif action == "merge":
                if not ahead:
                    state["head"] = NEW
            else:
                self.fail("Unexpected command")
            return ""

        fleet.command.side_effect = git
        for key, operation in [("links", links.synchronize), ("index", fleet.index), ("report", fleet.atomic_json)]:
            if key == fail:
                operation.side_effect = RuntimeError(PRIVATE)
        stream = io.StringIO()
        with (
            patch.dict(sys.modules, {"fleet": fleet, "skill_links": links}),
            redirect_stdout(stream),
            redirect_stderr(stream),
        ):
            try:
                runpy.run_path(str(SCRIPT), run_name="__main__")
                code = 0
            except SystemExit as exit_signal:
                code = exit_signal.code
        fleet.atomic_json.assert_called_once()
        path, report = fleet.atomic_json.call_args.args
        self.assertEqual(path, fleet.AI / "state/skills-sync.json")
        self.assertNotIn(PRIVATE, stream.getvalue() + json.dumps(report))
        self.assertEqual(code, 1 if fail else 0)
        self.assertEqual(stream.getvalue().strip(), "failure" if fail else report["status"])
        self.indexed = fleet.index.called
        self.linked = links.synchronize.called
        return report

    def test_each_failure_is_visible_and_private(self):
        for stage in ("branch", "status", "fetch", "merge", "rev-parse", "links", "index", "report"):
            with self.subTest(stage=stage):
                report = self.invoke(fail=stage)
                if stage != "report":
                    self.assertEqual(report["status"], "failure")
                    self.assertIn(stage, report["reason"])

    def test_detached_does_nothing(self):
        self.assertEqual(self.invoke(branch="")["status"], "deferred")
        self.assertEqual(self.calls, [["git", "branch", "--show-current"]])
        self.assertFalse(self.linked or self.indexed)

    def test_dirty_refreshes_only_local_views(self):
        self.assertEqual(self.invoke(dirty=True)["status"], "deferred")
        self.assertEqual([args[1] for args in self.calls], ["branch", "status"])
        self.assertIn("--untracked-files=normal", self.calls[-1])
        self.assertIn("--ignore-submodules=none", self.calls[-1])
        self.assertTrue(self.linked and self.indexed)

    def test_concurrent_changes_defer_merge(self):
        for state in ({"dirty": True}, {"branch": "other"}, {"head": "c" * 40}):
            with self.subTest(state=state):
                self.assertEqual(self.invoke(after=state)["status"], "deferred")
                self.assertNotIn("merge", [args[1] for args in self.calls])
                self.assertFalse(self.linked or self.indexed)

    def test_explicit_branch_and_guarded_fast_forward(self):
        result = self.invoke(branch="topic/name")
        self.assertEqual(result["revision"], NEW)
        self.assertEqual(result["status"], "synchronized")
        self.assertEqual(result["skills"], {"skills": 2})
        self.assertTrue(self.indexed)
        fetch = next(args for args in self.calls if args[1] == "fetch")
        self.assertIn("refs/heads/topic/name:refs/remotes/origin/topic/name", fetch)
        merge = next(args for args in self.calls if args[1] == "merge")
        self.assertIn("--ff-only", merge)
        self.assertIn("--no-overwrite-ignore", merge)
        self.assertIn("--no-autostash", merge)
        self.assertEqual(merge[-1], NEW)

    def test_local_commits_are_preserved_and_reported(self):
        result = self.invoke(ahead=True)
        self.assertEqual(result["status"], "deferred")
        self.assertEqual(result["revision"], OLD)
        self.assertTrue(self.linked and self.indexed)


if __name__ == "__main__":
    unittest.main()
