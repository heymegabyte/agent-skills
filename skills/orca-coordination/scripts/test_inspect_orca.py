"""Run python3 -B scripts/test_inspect_orca.py from this skill's directory."""

import json
import subprocess
import sys
import unittest
from unittest.mock import patch

from inspect_orca import inventory, read


class TestInventory(unittest.TestCase):
    def test_no_path_never_executes(self):
        with patch("subprocess.run") as run:
            self.assertEqual(inventory(None)["state"], "no_explicit_cli")
            self.assertEqual(inventory("orca")["state"], "invalid_path")
            run.assert_not_called()

    def test_partial_status_stops_inventory(self):
        for response in ({}, {"runtime": {"reachable": False}},
                         {"runtime": {"reachable": "true"}}, {"app": {"restarting": {"since": 1}}}):
            calls = []

            def probe(_, *args):
                calls.append(args)
                return response

            result = inventory(sys.executable, probe)
            self.assertNotEqual(result["state"], "reachable")
            self.assertEqual(calls, [("status", "--json")])

    def test_success_is_redacted_and_read_only(self):
        replies = {
            ("status", "--json"): {"runtime": {"reachable": True}, "caller": {"live": True}},
            ("worktree", "current", "--json"): {"worktree": {"id": "hidden", "hostId": "local"}},
            ("agent", "installed", "--json"): {"agents": [{"id": "codex"}, {"id": "hidden"}]},
            ("mcp", "list", "--json"): {"servers": [{"name": "hidden"}]},
            ("skills", "get", "orchestration"): {"guide": True},
        }
        result = inventory(sys.executable, lambda _, *args: replies.pop(args))
        self.assertFalse(replies)
        self.assertEqual(result["state"], "reachable")
        self.assertEqual(result["requested_agent_ids_detected"], ["codex"])
        self.assertEqual(result["host_mcp_count"], 1)
        self.assertTrue(result["orchestration_guide_returned"])
        self.assertNotIn("hidden", json.dumps(result))

    @patch("subprocess.run")
    def test_response_and_timeout(self, run):
        for raw in (b"invalid", b'{"ok":false,"result":{"bad":true}}', b"null"):
            run.return_value.stdout = raw
            self.assertEqual(read("mock", "status", "--json"), {})
        run.return_value.stdout = b'{"ok":true,"result":{"good":true}}'
        self.assertEqual(read("mock", "status", "--json"), {"good": True})
        run.side_effect = subprocess.TimeoutExpired("mock", 8)
        self.assertEqual(read("mock", "status", "--json"), {})


if __name__ == "__main__":
    unittest.main()
