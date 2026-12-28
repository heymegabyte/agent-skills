"""Verify RTX selection requires the GPU probe and the exact catalog entry."""

import importlib.util
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "rtx_task_route",
    Path(__file__).resolve().parents[2] / "bin" / "rtx-task-route.py",
)
rtx = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rtx)


class RtxTaskRouteTests(unittest.TestCase):
    def test_catalog_requires_exact_model(self):
        response = subprocess.CompletedProcess([], 0, b'{"data":[{"id":"nomic:latest"}]}')
        with patch.object(rtx.subprocess, "run", return_value=response) as run:
            self.assertIsNone(rtx.unavailability(rtx.HOSTS[0], "nomic:latest"))
            self.assertIn("unavailable", rtx.unavailability(rtx.HOSTS[0], "nomic"))
            self.assertNotIn("nomic", run.call_args.args[0][-1])

    def test_transport_device_timeout_and_malformed_catalog(self):
        for code, stdout, reason in [
            (255, b"", "unreachable"),
            (20, b"", "GPU readiness"),
            (28, b"", "timed out"),
            (0, b'{"data":[{}]}', "invalid"),
        ]:
            with (
                self.subTest(code=code),
                patch.object(
                    rtx.subprocess,
                    "run",
                    return_value=subprocess.CompletedProcess([], code, stdout),
                ),
            ):
                self.assertIn(reason, rtx.unavailability(rtx.HOSTS[0], "nomic"))
        with patch.object(rtx.subprocess, "run", side_effect=subprocess.TimeoutExpired("ssh", 10)):
            self.assertIn("timed out", rtx.unavailability(rtx.HOSTS[0], "nomic"))

    def test_readiness_ignores_curl_defaults_and_rejects_ambiguous_catalogs(self):
        self.assertIn("curl -q ", rtx.PROBE)
        for raw in [
            b'{"data":[],"data":[{"id":"ok"}]}',
            b'{"data":[{"id":"ok"}],"error":"failed"}',
            b'{"data":[{"id":"ok"}]}' + b" " * 131072,
            b"[" * 2000 + b"]" * 2000,
        ]:
            with patch.object(rtx.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, raw)):
                self.assertIn("invalid", rtx.unavailability(rtx.HOSTS[0], "ok"))
