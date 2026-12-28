"""Simulate process group races without sending signals to real processes."""

import io
import json
import os
import runpy
import signal
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, call, patch

ADAPTER = Path(__file__).resolve().parents[1] / "openclaw-fleet/cli.py"


class Cleanup(unittest.TestCase):
    def setUp(self):
        self.stop = runpy.run_path(str(ADAPTER))["stop_cli_group"]
        self.child = Mock(pid=321, returncode=0)
        self.child.poll.return_value = 0
        self.kill = self.enterContext(patch("os.killpg"))
        self.sleep = self.enterContext(patch("time.sleep"))

    def test_denied_cleanup_preserves_failure_trace_without_repeating_termination(self):
        home = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        main = runpy.run_path(str(ADAPTER))["main"]
        self.kill.side_effect = PermissionError("private reason")
        with (
            patch.dict(os.environ, {"HOME": str(home)}, clear=True),
            patch("sys.argv", [str(ADAPTER)]),
            patch("sys.stdin", io.StringIO("Do the task.")),
            patch("sys.stderr", io.StringIO()) as stderr,
            patch("signal.signal"),
            patch("subprocess.Popen", return_value=self.child) as launch,
            patch("subprocess.check_output", return_value="fixture"),
            patch.dict(
                main.__globals__,
                {
                    "build_command": lambda *args: (["fake"], False, {}),
                    "exchange": Mock(side_effect=TimeoutError()),
                },
            ),
        ):
            self.assertEqual(main(), 1)
        launch.assert_called_once()
        self.assertEqual(self.kill.call_args_list.count(call(321, signal.SIGTERM)), 1)
        trace = json.loads(next((home / "ai/logs/manual").glob("compute-*.json")).read_text())
        self.assertEqual(trace["exitCode"], 1)
        self.assertIn("PermissionError", trace["failures"])
        self.assertNotIn("private reason", stderr.getvalue() + json.dumps(trace))

    def test_gone_after_denial(self):
        self.kill.side_effect = [None, PermissionError(), PermissionError(), ProcessLookupError()]
        self.stop(self.child)
        self.assertEqual(
            self.kill.call_args_list,
            [call(321, signal.SIGTERM), call(321, signal.SIGKILL), call(321, 0), call(321, 0)],
        )

    def test_cannot_confirm_exit(self):
        self.kill.side_effect = PermissionError()
        with self.assertRaises(PermissionError):
            self.stop(self.child)
        self.assertLessEqual(self.kill.call_count, 6)
        self.assertTrue(all(c == call(321, 0) for c in self.kill.call_args_list[1:]))

    def test_live_denial_is_immediate(self):
        self.child.poll.return_value = None
        self.kill.side_effect = PermissionError()
        with self.assertRaises(PermissionError):
            self.stop(self.child)
        self.kill.assert_called_once_with(321, signal.SIGTERM)
        self.sleep.assert_not_called()

    def test_visible_group_after_denial_is_not_success(self):
        self.kill.side_effect = [PermissionError(), None]
        with self.assertRaises(PermissionError):
            self.stop(self.child)
        self.assertEqual(self.kill.call_args_list, [call(321, signal.SIGTERM), call(321, 0)])


if __name__ == "__main__":
    unittest.main()
