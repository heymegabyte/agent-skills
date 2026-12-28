import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import yaml

ROOT = Path(__file__).resolve().parents[2]
CALLER = Path(".github/workflows/run-the-loop.yml")
PIN = "abcde12345" * 4


class ManualCallers(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.script = self.root / "update-callers.py"
        shutil.copyfile(ROOT / "control-plane/update-callers.py", self.script)
        self.projects = [{"repository": "heymegabyte/" + name, "enabled": True} for name in ("old", "new")]
        (self.root / "fleet.py").write_text(
            "from pathlib import Path\nimport json\nAI=Path(__file__).parent\ndef manifest(): return json.loads((AI/'fixture.json').read_text())\n"
        )
        self.old = self.root / "repos/old" / CALLER
        self.old.parent.mkdir(parents=True)
        self.old.write_text("on:\n  schedule:\n    - cron: '2,17,32,47 * * * *'\n")
        self.new = self.root / "repos/new" / CALLER
        (self.root / "repos/new").mkdir()

    def generate(self, pin, *options):
        (self.root / "fixture.json").write_text(json.dumps({"projects": self.projects}))
        return subprocess.run(
            [sys.executable, "-E", "-S", str(self.script), pin, *options], cwd=self.root, text=True, capture_output=True
        )

    def test_preview_reports_local_actions_without_writes(self):
        original = self.old.read_bytes()
        result = self.generate(PIN, "--dry-run")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("heymegabyte/old: would update", result.stdout)
        self.assertIn("heymegabyte/new: would create", result.stdout)
        self.assertEqual(self.old.read_bytes(), original)
        self.assertFalse((self.root / "repos/new/.github").exists())
        self.assertEqual(self.generate(PIN).returncode, 0)
        self.projects[1]["enabled"] = False
        replay = self.generate(PIN, "--dry-run")
        self.assertEqual(replay.returncode, 0, replay.stderr)
        self.assertIn("heymegabyte/old: unchanged", replay.stdout)
        self.assertNotIn("heymegabyte/new", replay.stdout)

    def test_preview_cannot_publish(self):
        original = self.old.read_bytes()
        for flags in [("--dry-run", "--push"), ("--push", "--dry-run"), ("--dry",)]:
            result = self.generate(PIN, *flags)
            self.assertEqual(result.returncode, 2)
            self.assertFalse(result.stdout)
        self.assertEqual(self.old.read_bytes(), original)
        self.assertFalse(self.new.exists())

    def test_blocked_parent_fails_before_first_write(self):
        original = self.old.read_bytes()
        for parent in (self.new.parent.parent, self.new.parent):
            parent.parent.mkdir(exist_ok=True)
            parent.write_text("owner data")
            for flags in [(), ("--dry-run",)]:
                result = self.generate(PIN, *flags)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(self.old.read_bytes(), original)
                self.assertFalse(result.stdout)
                self.assertEqual(parent.read_text(), "owner data")
            parent.unlink()

    def test_manual_only(self):
        shared = yaml.load((ROOT / CALLER).read_text(), Loader=yaml.BaseLoader)
        self.assertEqual(set(shared["on"]), {"workflow_call"})
        result = self.generate(PIN)
        self.assertEqual(result.returncode, 0, result.stderr)
        for name, path in [("old", self.old), ("new", self.new)]:
            doc = yaml.load(path.read_text(), Loader=yaml.BaseLoader)
            self.assertEqual(set(doc["on"]), {"workflow_dispatch"})
            inputs = doc["on"]["workflow_dispatch"]["inputs"]
            self.assertEqual(set(inputs), {"runtime", "objective"})
            self.assertEqual(inputs["runtime"]["options"], ["codex", "claude", "deepseek"])
            job = doc["jobs"]["loop"]
            self.assertEqual(job["uses"], f"heymegabyte/agent-skills/{CALLER}@{PIN}")
            self.assertEqual(job["with"]["project"], f"heymegabyte/{name}")
            self.assertEqual(job["with"]["shared-revision"], PIN)
            self.assertLessEqual(set(job["with"]), set(shared["on"]["workflow_call"]["inputs"]))
            for key in inputs:
                self.assertIn(f"inputs.{key}", job["with"][key])
        replay = self.generate(PIN)
        self.assertEqual(replay.returncode, 0, replay.stderr)
        self.assertEqual(replay.stdout.count("already pinned"), 2)

    def test_reject_mutable_pin_before_writing(self):
        original = self.old.read_bytes()
        result = self.generate("main")
        self.assertIn("immutable", result.stderr)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.old.read_bytes(), original)
        self.assertFalse(self.new.exists())

    def test_disabled_targets_are_untouched(self):
        self.projects[1]["enabled"] = False
        result = self.generate(PIN)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(self.new.exists())

    def test_invalid_roster_fails_before_first_write(self):
        original = self.old.read_bytes()
        for row in [
            {"repository": "heymegabyte/new", "enabled": "true"},
            {"repository": "heymegabyte/new"},
            {"repository": "other/new", "enabled": True},
            {"repository": "heymegabyte/OLD", "enabled": True},
            {"repository": "heymegabyte/agent-skills", "enabled": True},
            {"repository": "heymegabyte/..", "enabled": True},
            {"repository": "heymegabyte/missing", "enabled": True},
        ]:
            self.projects[1] = row
            with self.subTest(row=row):
                self.assertNotEqual(self.generate(PIN).returncode, 0)
                self.assertEqual(self.old.read_bytes(), original)

    def test_linked_destination_stops_all_writes(self):
        original = self.old.read_bytes()
        (self.root / "repos/new/.github").symlink_to(self.root)
        self.assertNotEqual(self.generate(PIN).returncode, 0)
        self.assertEqual(self.old.read_bytes(), original)
        self.assertFalse((self.root / "workflows").exists())

    def test_numeric_revision_is_a_string_and_token_is_read_only(self):
        self.assertEqual(self.generate("1" * 40).returncode, 0)
        text = self.new.read_text()
        doc = yaml.safe_load(text)
        self.assertEqual(doc["permissions"], {"contents": "read"})
        self.assertEqual(doc["jobs"]["loop"]["with"]["shared-revision"], "1" * 40)

    def test_real_roster_has_no_cron(self):
        roster = json.loads((ROOT / "control-plane/fleet.json").read_text())
        self.assertNotIn("schedule", roster)
        self.projects = roster["projects"]
        for row in self.projects:
            (self.root / "repos" / row["repository"].split("/")[1]).mkdir()
        result = self.generate(PIN)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.count(PIN), sum(p["enabled"] for p in self.projects))


class CallerPublication(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.local = self.root / "repos/fixture"
        self.local.mkdir(parents=True)
        self.remote = self.root / "remote.git"
        self.repo = "heymegabyte/fixture"
        env = {
            "HOME": str(self.root),
            "GIT_CONFIG_NOSYSTEM": "1",
            "PATH": os.environ["PATH"],
            "GIT_AUTHOR_NAME": "Fixture",
            "GIT_AUTHOR_EMAIL": "fixture@example.invalid",
            "GIT_COMMITTER_NAME": "Fixture",
            "GIT_COMMITTER_EMAIL": "fixture@example.invalid",
        }
        self.enterContext(patch.dict(os.environ, env, clear=True))
        spec = importlib.util.spec_from_file_location("caller_generation", ROOT / "control-plane/update-callers.py")
        self.module = importlib.util.module_from_spec(spec)
        with patch.object(sys, "path", [str(ROOT / "control-plane"), *sys.path]):
            spec.loader.exec_module(self.module)
        self.module.AI = self.root
        self.module.manifest = lambda: {"projects": [{"repository": self.repo, "enabled": True}]}
        self.git("init", "--bare", "-b", "main", str(self.remote))
        self.git("init", "-b", "main")
        self.git("remote", "add", "origin", str(self.remote))
        self.git("commit", "--allow-empty", "-m", "baseline")
        self.git("push", "origin", "main")
        self.base = self.git("rev-parse", "HEAD")
        self.lookup = self.module.check_shared
        self.shared = self.enterContext(patch.object(self.module, "check_shared"))

    def git(self, *args):
        return self.module.git(self.local, *args)

    def test_preview_preserves_index_and_refs_and_rejects_local_edits(self):
        path = self.local / CALLER
        path.parent.mkdir(parents=True)
        path.write_text("prior caller")
        self.git("add", str(CALLER))
        self.git("commit", "-m", "prior caller")
        head = self.git("rev-parse", "HEAD")
        index = self.local / ".git/index"
        before = index.read_bytes()
        path.touch()
        with patch.object(self.module, "remote_head", side_effect=AssertionError("remote lookup")):
            self.module.generate(PIN, False, dry_run=True)
            self.assertEqual(path.read_text(), "prior caller")
            self.assertEqual(index.read_bytes(), before)
            path.write_text("owner edit")
            with self.assertRaisesRegex(ValueError, "local caller changes"):
                self.module.generate(PIN, False, dry_run=True)
            with self.assertRaises(ValueError):
                self.module.generate(PIN, True, dry_run=True)
        self.assertEqual(path.read_text(), "owner edit")
        self.assertEqual(self.git("rev-parse", "HEAD"), head)
        self.assertEqual(self.module.remote_head(self.local), self.base)
        self.shared.assert_not_called()

    def tracked_caller(self):
        path = self.local / CALLER
        path.parent.mkdir(parents=True)
        path.write_text("prior caller")
        self.git("add", "--", str(CALLER))
        self.git("commit", "-m", "prior caller")
        self.git("push", "origin", "main")
        return path

    def test_hidden_edits_are_never_replaced(self):
        path = self.tracked_caller()
        head = self.git("rev-parse", "HEAD")
        for flag in ("assume-unchanged", "skip-worktree"):
            self.git("update-index", "--" + flag, "--", str(CALLER))
            path.write_text("owner edit")
            self.assertEqual(self.git("status", "--porcelain"), "")
            index = (self.local / ".git/index").read_bytes()
            for push, preview in [(False, True), (False, False), (True, False)]:
                with self.subTest(flag=flag, push=push, preview=preview), patch.object(self.module, "origin"):
                    with self.assertRaisesRegex(ValueError, "hidden caller"):
                        self.module.generate(PIN, push, dry_run=preview)
                    self.assertEqual(path.read_text(), "owner edit")
                    self.assertEqual((self.local / ".git/index").read_bytes(), index)
                    self.assertEqual(self.git("rev-parse", "HEAD"), head)
                    self.assertEqual(self.module.remote_head(self.local), head)
            path.write_text("prior caller")
            self.git("update-index", "--no-" + flag, "--", str(CALLER))
        self.shared.assert_not_called()

    def test_sparse_absence_after_preflight_is_preserved(self):
        path = self.tracked_caller()
        head = self.git("rev-parse", "HEAD")

        def exclude_caller(revision):
            self.git("update-index", "--skip-worktree", "--", str(CALLER))
            path.unlink()

        self.shared.side_effect = exclude_caller
        with patch.object(self.module, "origin"), self.assertRaisesRegex(ValueError, "hidden caller"):
            self.module.generate(PIN, True)
        self.assertFalse(path.exists())
        self.assertEqual(self.git("ls-files", "-v", "--", str(CALLER)), "S " + str(CALLER))
        self.assertEqual(self.module.remote_head(self.local), head)

    def test_rollout_and_replay(self):
        with patch.object(self.module, "origin"):
            for _ in range(2):
                self.module.generate(PIN, True)
        self.shared.assert_called_with(PIN)
        self.assertEqual(self.git("rev-list", "--count", "HEAD"), "2")
        self.assertEqual(self.git("status", "--porcelain"), "")
        self.assertEqual(self.module.remote_head(self.local), self.git("rev-parse", "HEAD"))
        self.assertEqual(self.git("diff", "--name-only", self.base, "HEAD"), str(CALLER))

    def test_remote_identity_checks_fetch_and_push(self):
        with self.assertRaises(ValueError):
            self.module.generate(PIN, True)
        self.shared.assert_not_called()
        self.git("remote", "set-url", "origin", f"https://github.com/{self.repo}.git")
        self.module.origin(self.local, self.repo)
        self.git("remote", "set-url", "--push", "origin", str(self.remote))
        with self.assertRaises(ValueError):
            self.module.origin(self.local, self.repo)
        self.assertFalse((self.local / CALLER).exists())

    def test_reject_ahead_dirty_or_non_main_before_publication(self):
        with patch.object(self.module, "origin"):
            draft = self.local / "unrelated"
            draft.write_text("owner work")
            self.git("add", "unrelated")
            with self.assertRaises(ValueError):
                self.module.generate(PIN, True)
            self.git("commit", "-m", "private")
            with self.assertRaises(ValueError):
                self.module.generate(PIN, True)
            self.git("switch", "-c", "other")
            with self.assertRaises(ValueError):
                self.module.generate(PIN, True)
            self.assertEqual(draft.read_text(), "owner work")
            self.assertFalse((self.local / CALLER).exists())
            self.assertEqual(self.module.remote_head(self.local), self.base)

    def test_existing_edit_not_overwritten_even_in_local_mode(self):
        path = self.local / CALLER
        path.parent.mkdir(parents=True)
        path.write_text("local")
        with self.assertRaises(ValueError):
            self.module.generate(PIN, False)
        self.assertEqual(path.read_text(), "local")

    def test_commit_hook_changes_cannot_be_published(self):
        hook = self.local / ".git/hooks/pre-commit"
        hook.write_text(
            "#!/bin/sh\nprintf changed >.github/workflows/run-the-loop.yml\ngit add .github/workflows/run-the-loop.yml\n"
        )
        hook.chmod(0o700)
        with patch.object(self.module, "origin"), self.assertRaisesRegex(ValueError, "unexpected commit"):
            self.module.generate(PIN, True)
        self.assertEqual(self.module.remote_head(self.local), self.base)

    def test_shared_pin_is_required_before_edits(self):
        self.shared.side_effect = ValueError("unconfirmed shared revision")
        with patch.object(self.module, "origin"), self.assertRaisesRegex(ValueError, "unconfirmed"):
            self.module.generate(PIN, True)
        self.assertFalse((self.local / CALLER).exists())

    def test_local_generation_replays_without_overwriting_or_publishing(self):
        self.module.generate(PIN, False)
        path = self.local / CALLER
        before = path.stat()
        self.module.generate(PIN, False)
        self.assertEqual(path.stat().st_ino, before.st_ino)
        self.assertEqual(self.module.remote_head(self.local), self.base)
        self.shared.assert_not_called()

    def test_shared_lookup_requires_matching_commit_and_workflow_file(self):
        with patch.object(self.module, "run", side_effect=[PIN.encode(), b"dir"]):
            with self.assertRaises(ValueError):
                self.lookup(PIN)
        with patch.object(self.module, "run", return_value=b"changed") as run:
            with self.assertRaises(ValueError):
                self.lookup(PIN)
            run.assert_called_once()
        with patch.object(self.module, "run", side_effect=[PIN.encode(), b"file"]) as run:
            self.lookup(PIN)
            self.assertIn(f"repos/heymegabyte/agent-skills/contents/{CALLER}?ref={PIN}", run.call_args.args)
