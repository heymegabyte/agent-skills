"""Test that the route checks actual swarm and daemon status before the hook."""

import importlib.util
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "ruflo_task_start",
    Path(__file__).resolve().parents[2] / "bin" / "ruflo-task-start.py",
)
ruflo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ruflo)


class RufloTaskStartTests(unittest.TestCase):
    def test_absent_or_inactive_swarm_never_dispatches_hook(self):
        for payload, reason in [
            ('{"status":"no_swarm","totalSwarms":0}', "no active swarm"),
            ('{"status":"stopped","totalSwarms":1,"swarmId":"old"}', "did not report"),
        ]:
            with patch.object(ruflo, "invoke", return_value=f"\nResult:\n{payload}") as invoke:
                self.assertIn(reason, ruflo.select_route(["node"], Path.cwd(), "test"))
                invoke.assert_called_once()

    def test_daemon_is_required_before_hook(self):
        swarm = '\nResult:\n{"status":"active","totalSwarms":1,"swarmId":"current"}'
        with patch.object(ruflo, "invoke", side_effect=[swarm, "| Status: ○ STOPPED |"]) as invoke:
            self.assertIn("daemon is unavailable", ruflo.select_route(["node"], Path.cwd(), "test"))
            self.assertEqual(invoke.call_count, 2)
        with patch.object(ruflo, "invoke", side_effect=[swarm, "| Status: ● RUNNING |", "ok"]) as invoke:
            self.assertIsNone(ruflo.select_route(["node"], Path.cwd(), "test"))
            self.assertEqual(invoke.call_args.args[2:4], ("hooks", "pre-task"))
            self.assertNotIn("--auto-spawn", invoke.call_args.args)

    def test_timeout_falls_back(self):
        with patch.object(ruflo, "invoke", side_effect=subprocess.TimeoutExpired("node", 12)):
            self.assertIn("timed out", ruflo.select_route(["node"], Path.cwd(), "test"))

    def test_ambiguous_swarm_and_daemon_states_cannot_dispatch(self):
        for identity, status in [
            ("current", "| Status: NOT RUNNING |"),
            ("current", "| Status: RUNNING |\n| Status: STOPPED |"),
            ("  ", "| Status: ● RUNNING |"),
        ]:
            swarm = '\nResult:\n{"status":"active","swarmId":"' + identity + '"}'
            with patch.object(ruflo, "invoke", side_effect=[swarm, status, "ok"]) as invoke:
                self.assertIsNotNone(ruflo.select_route(["node"], Path.cwd(), "test"))
                self.assertLessEqual(invoke.call_count, 2)

    def test_daemon_mode_labels(self):
        swarm = '\nResult:\n{"status":"active","swarmId":"test"}'
        for status in ["│ Status: ● RUNNING (foreground) │", "| Status: ● RUNNING (background) |"]:
            with patch.object(ruflo, "invoke", side_effect=[swarm, status, "ok"]) as invoke:
                self.assertIsNone(ruflo.select_route(["node"], Path.cwd(), "test"))
                self.assertEqual(invoke.call_count, 3)
