import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from run_context import category, child_environment, context_routing_guidance, packet, recent_receipts, validate_report
from skill_links import synchronize


class ContractTests(unittest.TestCase):
    def test_fleet_context_routes_come_from_managed_policy(self):
        root = Path(__file__).resolve().parents[2]
        guidance = context_routing_guidance(root)
        core = next(
            line[2:]
            for line in (root / "policies/operational-prompt-hydration.md").read_text().splitlines()
            if line.startswith("> ")
        )
        self.assertTrue(core.endswith(guidance))
        for phrase in ("Codebase Memory", "Context Mode", "qualified RTK", "byte-sensitive", "rtk recall"):
            self.assertIn(phrase, guidance)
        with tempfile.TemporaryDirectory() as t:
            self.assertIn("Read the context routing", context_routing_guidance(Path(t)))

    def test_bad_report_cannot_break_finalizer(self):
        for d in ({"tests": "pass"}, {"deployment": []}, {"majorActions": [{}]}, {"tests": [{"status": []}]}):
            with self.assertRaises(ValueError):
                validate_report(d)
        self.assertEqual(validate_report({})["tests"], [])
        self.assertEqual(validate_report({"completionState": "complete"})["completionState"], "complete")
        with self.assertRaises(ValueError):
            validate_report({"completionState": "pending"})
        self.assertEqual(
            validate_report({"deployment": {"status": "not attempted", "url": None}})["deployment"]["url"], ""
        )
        with self.assertRaises(ValueError):
            validate_report({"deployment": {"url": "javascript:alert(1)"}})

    def test_report_preserves_exit_codes_and_rejects_invalid_values(self):
        report = validate_report({"tests": [{"command": "probe", "exit_code": -15, "expected_exit_code": -15}]})
        self.assertEqual(report["tests"][0]["exit_code"], -15)
        self.assertEqual(report["tests"][0]["expected_exit_code"], -15)
        for invalid in ({"exit_code": False}, {"exit_code": "0"}, {"exit_code": 2**53}, {"expected_exit_code": 0}):
            with self.assertRaises(ValueError):
                validate_report({"tests": [invalid]})

    def test_actions_control_files_are_not_native_capabilities(self):
        self.assertEqual(
            child_environment({"GITHUB_ENV": "secretpath", "GITHUB_TOKEN": "s", "AI_RUN_ID": "run", "PATH": "bin"}),
            {"AI_RUN_ID": "run", "PATH": "bin"},
        )

    def test_receipts_are_project_scoped_and_malformed_tolerated(self):
        with tempfile.TemporaryDirectory() as t:
            ai = Path(t)
            for folder, data in [
                ("owner--repo-1", {"project": "owner/repo", "status": "failure"}),
                ("owner--repo-2", {"project": "other/repo", "status": "success"}),
            ]:
                p = ai / "logs" / folder
                p.mkdir(parents=True)
                (p / "run.json").write_text(json.dumps(data))
            d = packet(ai, {"repository": "owner/repo"}, ai, ai / "work", "a" * 40)
            self.assertEqual(len(d["priorRuns"]), 1)
            self.assertNotIn("other/repo", json.dumps(d))

    def test_rtk_handoff_carries_only_bounded_project_counters(self):
        with tempfile.TemporaryDirectory() as t:
            ai = Path(t)
            valid = {
                "bash_tool_events": 0,
                "raw_bytes_observed": 40,
                "missing_receipts": True,
                "presented_bytes_observed": -1,
                "transcript": "private-marker",
            }
            fixtures = {
                "current": {
                    "project": "owner/repo",
                    "runId": "current",
                    "rtkReceipts": [
                        None,
                        {"adapterObservations": []},
                        {"adapterObservations": {"observed_completed_bash_payloads": 2}},
                        *([{"adapterObservations": valid}] * 10),
                    ],
                },
                "legacy": {"project": "owner/repo", "runId": "legacy"},
                "foreign": {"project": "other/repo", "rtkReceipts": [{"adapterObservations": valid}]},
                "invalid": [],
            }
            for name, data in fixtures.items():
                p = ai / "logs" / ("owner--repo-" + name)
                p.mkdir(parents=True)
                (p / "run.json").write_text(json.dumps(data))
            context = packet(ai, {"repository": "owner/repo"}, ai, ai / "work", "a" * 40)
            runs = {row["runId"]: row for row in context["priorRuns"]}
            self.assertEqual(set(runs), {"current", "legacy"})
            self.assertEqual(
                runs["current"]["rtkObservations"],
                [{"observed_completed_bash_payloads": 2}] + [{"bash_tool_events": 0, "raw_bytes_observed": 40}] * 7,
            )
            self.assertNotIn("rtkObservations", runs["legacy"])
            self.assertNotIn("private-marker", json.dumps(context))

    def test_new_skills_linked_and_owner_overrides_preserved(self):
        with tempfile.TemporaryDirectory() as t:
            base = Path(t)
            root = base / "source"
            root.mkdir()
            (root / "control-plane").mkdir()
            source = Path(__file__).resolve().parents[1] / "skills-doctor.py"
            (root / "control-plane/skills-doctor.py").write_text(source.read_text())
            skill = root / "new-skill"
            skill.mkdir()
            (skill / "SKILL.md").write_text("---\nname: new-skill\ndescription: A valid test skill.\n---\n")
            home = base / "home"
            owned = home / ".claude/skills/new-skill"
            owned.mkdir(parents=True)
            (owned / "owner.txt").write_text("keep")
            r = synchronize(root, home)
            self.assertEqual(r["skills"], 1)
            self.assertTrue((home / ".codex/skills/new-skill").is_symlink())
            self.assertTrue((owned / "owner.txt").exists())

    def test_workflow_shell_blocks_are_parseable(self):
        import yaml

        root = Path(__file__).resolve().parents[2]
        document = yaml.safe_load((root / ".github/workflows/run-the-loop.yml").read_text())
        for job in document["jobs"].values():
            for step in job["steps"]:
                if "run" in step:
                    subprocess.run(["bash", "-n"], input=step["run"], text=True, check=True)


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.logs = self.root / "logs"
        self.logs.mkdir()
        self.work = self.root / "worktrees/repo/owner--repo-local-100-1-9"
        self.work.mkdir(parents=True)

    def context(self):
        return packet(self.root, {"repository": "owner/repo"}, self.root, self.work, "a" * 40)

    def record(self, name):
        run = self.logs / ("owner--repo-" + name)
        run.mkdir()
        path = run / "run.json"
        path.write_text(json.dumps({"project": "owner/repo", "runId": name}))
        return path

    def test_ignore_current_foreign_and_linked_worktrees(self):
        self.record("local-100-1-9")
        self.record("previous")
        keep = self.work.parent / "owner--repo-local-90-1-9"
        keep.mkdir()
        (self.work.parent / "other--repo-local-90-1-9").mkdir()
        (self.work.parent / "owner--repo-local-80-1-9").symlink_to(self.root)
        result = self.context()
        self.assertEqual([r["runId"] for r in result["priorRuns"]], ["previous"])
        self.assertEqual(result["retainedWorktrees"], [str(keep)])

    def test_broken_and_linked_receipts_are_ignored(self):
        self.record("valid")
        outside = self.root / "foreign"
        outside.mkdir()
        foreign = outside / "run.json"
        foreign.write_text('{"project":"owner/repo","runId":"private-marker"}')
        (self.logs / "owner--repo-directory").symlink_to(outside)
        for name, target in [("link", foreign), ("broken", outside / "missing")]:
            path = self.record(name)
            path.unlink()
            path.symlink_to(target)
        path = self.record("hard")
        path.unlink()
        os.link(foreign, path)
        self.assertEqual([r["runId"] for r in self.context()["priorRuns"]], ["valid"])

    def test_invalid_nested_duplicate_and_oversize_records_do_not_hide_valid_history(self):
        self.record("valid")
        self.record("dup").write_text('{"project":"other/repo","project":"owner/repo"}')
        self.record("invalid").write_text('{"project":"owner/repo","other":NaN}')
        self.record("deep").write_text("[" * 3000 + "]" * 3000)
        self.record("big").write_text(" " * 200001)
        self.assertEqual([r["runId"] for r in self.context()["priorRuns"]], ["valid"])

    def test_zero_limit_and_stable_order(self):
        for name in ("c", "b", "a", "d"):
            os.utime(self.record(name), (100, 100))
        self.assertEqual(recent_receipts(self.root, "owner/repo", 0), [])
        self.assertEqual([r["runId"] for r in self.context()["priorRuns"]], ["a", "b", "c"])

    def test_skip_stale_content_and_nonregular_files(self):
        for n in range(12):
            os.utime(self.record(str(n)), (100 + n, 100 + n))
        pipe = self.record("pipe")
        pipe.unlink()
        os.mkfifo(pipe)
        with patch("run_context.json.loads", wraps=json.loads) as decode:
            self.assertEqual([row["runId"] for row in self.context()["priorRuns"]], ["11", "10", "9"])
            self.assertEqual(decode.call_count, 3)

    def test_matching_verification_worktrees_and_invalid_scope(self):
        retained = self.work.parent / ("owner--repo-12-1-35-" + "a" * 32 + "-verified")
        retained.mkdir()
        (self.work.parent / (self.work.name + "-verified")).mkdir()
        self.assertEqual(self.context()["retainedWorktrees"], [str(retained)])
        for repository in ("owner/..", "owner/*", "else/owner/repo"):
            with self.assertRaises(ValueError):
                recent_receipts(self.root, repository)

    def test_invalid_deployment_and_truncation_rejected(self):
        for url in (
            "https:///missing",
            "https://a@b/",
            "https://[::1",
            "https://host:70000",
            "https://host:bad",
            "https://a|b/",
            "https://host/invalid%escape",
            "https://host/a<path>",
            "https://host\\other",
            "http://host\n",
            "https://host/" + ("a" * 4000),
        ):
            with self.subTest(url=url[:24]), self.assertRaises(ValueError):
                validate_report({"deployment": {"url": url}})
        for url in ("http://[::1]:8080/path", "https://example.org/a?q=x%20y#z"):
            self.assertEqual(validate_report({"deployment": {"url": url}})["deployment"]["url"], url)
        for field in ("status", "evidence", "command"):
            with self.assertRaises(ValueError):
                validate_report({"tests": [{field: "a" * 4001}]})

    def test_replaced_receipt_is_ignored_after_ranking(self):
        old = self.record("old")
        new = self.record("new")
        os.utime(old, (100, 100))
        from run_context import receipt_row

        def swap(logs, name, repo, info):
            if name.endswith("-new"):
                replacement = self.root / "replacement"
                replacement.write_text(new.read_text())
                replacement.replace(new)
            return receipt_row(logs, name, repo, info)

        with patch("run_context.receipt_row", side_effect=swap):
            self.assertEqual([r["runId"] for r in self.context()["priorRuns"]], ["old"])

    def test_failure_categories_and_workflow_capabilities(self):
        self.assertEqual(category("release authentication failed"), "authentication")
        self.assertEqual(category("Repository lease wait deadline exceeded"), "lease-timeout")
        env = {"GITHUB_ENV": "x", "ACTIONS_ID_TOKEN_REQUEST_URL": "x", "ACTIONS_RESULTS_URL": "x", "PATH": "bin"}
        self.assertEqual(child_environment(env), {"PATH": "bin"})


if __name__ == "__main__":
    unittest.main()
