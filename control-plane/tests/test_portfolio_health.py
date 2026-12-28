import importlib.util
import json
import os
import tempfile
import unittest
from io import StringIO
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "portfolio_health", Path(__file__).resolve().parents[1] / "portfolio-health.py"
)
health = importlib.util.module_from_spec(spec)
spec.loader.exec_module(health)


class PortfolioHealthTests(unittest.TestCase):
    def test_mixed_malformed_receipts_and_failure_streak(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            samples = [
                {
                    "project": "org/a",
                    "runId": "first",
                    "status": "success",
                    "startedAt": "2026-01-01T01:00:00Z",
                    "token": "never-output",
                },
                {
                    "project": "org/a",
                    "runId": "second",
                    "status": "failure",
                    "startedAt": "2026-01-02T01:00:00Z",
                    "objective": "never-output",
                },
                {"project": "org/b", "runId": "third", "status": "success", "startedAt": "2026-01-03T01:00:00Z"},
                {"project": "org/a", "runId": "fourth", "status": "failure", "startedAt": "invalid"},
            ]
            for i, sample in enumerate(samples):
                (root / str(i)).mkdir()
                (root / str(i) / "run.json").write_text(json.dumps(sample))
            (root / "bad").mkdir()
            (root / "bad/run.json").write_text("{bad")
            with patch.object(health, "command", side_effect=AssertionError("network forbidden")):
                report = health.project_health({"repository": "org/a", "enabled": True}, root, True)
            self.assertEqual(report["failureStreak"], 1)
            self.assertEqual(len(report["recentRuns"]), 2)
            self.assertTrue(report["lastSuccess"].startswith("2026-01-01"))
            self.assertNotIn("never-output", json.dumps(report))

    def test_github_whitelist_and_dedup(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "run").mkdir()
            (root / "run/run.json").write_text(
                json.dumps(
                    {
                        "project": "org/a",
                        "runId": "org--a-42-1",
                        "status": "failure",
                        "startedAt": "2026-01-01T01:00:00Z",
                    }
                )
            )
            response = [
                {
                    "databaseId": 42,
                    "conclusion": "success",
                    "status": "completed",
                    "createdAt": "2026-01-01T01:00:00Z",
                    "url": "https://github.com/org/a/actions/runs/42",
                    "secret": "never-output",
                }
            ]
            with patch.object(health, "command", return_value=json.dumps(response)) as execute:
                runs = health.run_history("org/a", root)
            self.assertEqual(len(runs), 1)
            self.assertEqual(runs[0]["status"], "success")
            self.assertNotIn("never-output", json.dumps(runs))
            self.assertIn("--limit", execute.call_args.args[0])

    def test_failed_github_does_not_invent_runs(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(health, "command", return_value=None):
                report = health.project_health({"repository": "org/a"}, Path(directory))
            self.assertEqual(report["recentRuns"], [])
            self.assertIsNone(report["lastSuccess"])
            self.assertEqual(report["scheduleObservation"], "not-observed")

    def test_collect_drops_untrusted_health_details(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = root / "fleet.json"
            manifest.write_text(json.dumps({"machine": "primary", "runnerInstances": 1, "projects": []}))

            def execute(argv):
                if argv[0] == "get-secret":
                    self.assertEqual(argv, ["get-secret", "--exists", "DEEPSEEK_API_KEY"])
                    return ""
                if argv[0] == "openclaw":
                    return json.dumps({"ok": True, "token": "never-output"})
                if argv[0] == "systemctl":
                    return "active"
                return "a" * 40

            with patch.object(health, "command", side_effect=execute):
                report = health.collect(manifest, root, True)
            self.assertEqual(report["gateway"], "healthy")
            self.assertTrue(report["deepseekSecretAvailable"])
            self.assertNotIn("never-output", json.dumps(report))

    def test_explicit_json_doctor_request(self):
        with (
            patch("sys.argv", ["portfolio-health.py", "--json", "--local-only"]),
            patch.object(health, "collect", return_value={"schema": 1}) as collect,
            patch("sys.stdout", new_callable=StringIO) as output,
        ):
            health.main()
        collect.assert_called_once_with(local_only=True)
        self.assertEqual(json.loads(output.getvalue()), {"schema": 1})

    def test_repeated_observations_do_not_inflate_streak(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for i in range(12):
                turn = root / str(i)
                turn.mkdir()
                turn.joinpath("run.json").write_text(
                    json.dumps(
                        {
                            "project": "org/a",
                            "runId": "org--a-43-1",
                            "status": "failure",
                            "startedAt": "2026-01-02T00:00:00Z",
                            "actionsUrl": "https://github.com/org/a/actions/runs/42",
                        }
                    )
                )
            row = {
                "databaseId": 42,
                "status": "success",
                "createdAt": "2026-01-01T00:00:00Z",
                "url": "https://github.com/org/a/actions/runs/43",
            }
            with patch.object(health, "command", side_effect=[json.dumps([row, row]), "active"]):
                report = health.project_health({"repository": "org/a"}, root)
            self.assertEqual(report["failureStreak"], 1)
            self.assertEqual([r["runId"] for r in report["recentRuns"]], ["org--a-43-1", "42"])
            self.assertTrue(all("url" not in r for r in report["recentRuns"]))

    def test_unsafe_and_oversized_logs(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            logs = base / "logs"
            logs.mkdir()
            body = json.dumps(
                {"project": "org/a", "startedAt": "2026-01-02T00:00:00Z", "runId": "linked", "status": "success"}
            )
            (base / "external").mkdir()
            target = base / "external/run.json"
            target.write_text(body)
            (logs / "alias").symlink_to(target.parent)
            (logs / "file").mkdir()
            (logs / "file/run.json").symlink_to(target)
            (logs / "shared").mkdir()
            os.link(target, logs / "shared/run.json")
            (logs / "large").mkdir()
            (logs / "large/run.json").write_text(body + " " * 200000)
            self.assertEqual(health.run_history("org/a", logs, True), [])
            (logs / "nested").mkdir()
            (logs / "nested/run.json").write_text("[" * 2000 + "]" * 2000)
            self.assertEqual(health.run_history("org/a", logs, True), [])

    def test_contradictory_status_does_not_mask_failure(self):
        row = {"databaseId": 42, "status": "in_progress", "conclusion": "success", "createdAt": "2026-01-01T00:00:00Z"}
        self.assertIsNone(health.clean_run(row, "org/a", True))
        local = dict(row, project="org/a", runId="local", status="failure", startedAt=row["createdAt"])
        self.assertEqual(health.clean_run(local, "org/a")["status"], "failure")

    def test_invalid_manifest_fields_cannot_inject_probes(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = root / "fleet.json"
            manifest.write_text(
                json.dumps(
                    {
                        "machine": True,
                        "runnerInstances": "invalid",
                        "projects": [{"repository": "org/.."}, {"repository": "org/a", "kind": []}],
                    }
                )
            )
            with patch.object(health, "command", return_value=None) as execute:
                report = health.collect(manifest, root)
            self.assertEqual(report["machine"], "unknown")
            self.assertEqual(report["runners"], [])
            self.assertEqual([p["repository"] for p in report["projects"]], ["org/a"])
            self.assertNotIn("kind", report["projects"][0])
            self.assertNotIn("org/..", str(execute.call_args_list))

    def test_invalid_manifests_fail_before_probes(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(health, "command") as execute:
            manifest = Path(directory) / "fleet.json"
            for value in ("{", "[]", '{"projects":false}'):
                manifest.write_text(value)
                with self.assertRaises(ValueError):
                    health.collect(manifest)
            execute.assert_not_called()

    def test_invalid_command_encoding_is_unavailable(self):
        with patch.object(health.subprocess, "run", side_effect=UnicodeDecodeError("utf8", b"\xff", 0, 1, "invalid")):
            self.assertIsNone(health.command(["gh", "run", "list"]))


if __name__ == "__main__":
    unittest.main()
