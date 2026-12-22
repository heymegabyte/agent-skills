"""Offline credential enrollment checks with synthetic data and an isolated home."""

import json
import os
import pty
import select
import subprocess
import sys
import tempfile
import termios
import time
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
MARKER = "fixture-only-value"
sys.path.insert(0, str(ROOT / "bin/lib"))
import fleet_enrollment as enrollment  # noqa: E402


class InteractiveEnrollment(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="fleet enrollment ")
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name).resolve()
        self.state = self.home / ".config/agent-fleet"

    def test_no_hidden_tty_no_input(self):
        for name, args, prompts in [
            ("fleet-secret-import.py", ["DEMO_KEY"], ""),
            ("fleet-infisical-setup.py", [], "https://example.invalid\nproject\ndev\n/\nclient\n"),
        ]:
            with self.subTest(name=name):
                result = subprocess.run(
                    [sys.executable, "-I", ROOT / "bin" / name, *args],
                    env={"HOME": str(self.home), "PATH": os.defpath},
                    start_new_session=True,
                    input=prompts + MARKER + "\n",
                    capture_output=True,
                    text=True,
                    timeout=5,
                )
                self.assertNotEqual(result.returncode, 0)
                self.assertNotIn(MARKER, result.stdout + result.stderr)
                self.assertFalse(self.state.exists())

    def terminal(self, name, *args, prompts=(), success=True):
        link = self.home / name
        if not link.is_symlink():
            link.symlink_to(ROOT / "bin" / name)
        reader, writer = pty.openpty()
        output = b""
        try:
            with subprocess.Popen(
                [sys.executable, "-I", "-B", link, *args],
                env={"HOME": str(self.home), "PATH": os.defpath},
                start_new_session=True,
                stdin=writer,
                stdout=writer,
                stderr=writer,
            ) as child:
                try:
                    for prompt, value in prompts:
                        deadline = time.monotonic() + 5
                        while prompt.encode() not in output:
                            if time.monotonic() >= deadline or child.poll() is not None:
                                self.fail("Expected enrollment prompt")
                            if select.select([reader], [], [], 0.1)[0]:
                                output += os.read(reader, 4096)
                        if value == MARKER:
                            self.assertFalse(termios.tcgetattr(writer)[3] & termios.ECHO)
                        os.write(reader, (value + "\n").encode())
                    status = child.wait(timeout=5)
                    while select.select([reader], [], [], 0)[0]:
                        output += os.read(reader, 4096)
                    self.assertNotIn(MARKER.encode(), output)
                    self.assertEqual(status == 0, success)
                finally:
                    if child.poll() is None:
                        child.kill()
        finally:
            os.close(reader)
            os.close(writer)

    def test_hidden_local_import_and_existing_key(self):
        command = "fleet-secret-import.py"
        self.terminal(command, "DEMO_KEY", prompts=[("Secret value (hidden)", MARKER)])
        path = self.state / "secrets/DEMO_KEY"
        self.assertEqual(path.stat().st_mode & 0o777, 0o600)
        self.assertEqual(path.parent.stat().st_mode & 0o777, 0o700)
        self.terminal(command, "DEMO_KEY", success=False)
        self.assertEqual(path.read_text(), MARKER)
        result = subprocess.run(
            [sys.executable, "-B", ROOT / "bin/fleet-get-secret.py", "--exists", "DEMO_KEY"],
            env={"HOME": str(self.home), "PATH": os.defpath},
            capture_output=True,
            timeout=5,
        )
        self.assertEqual((result.returncode, result.stdout), (0, b""))

    def test_empty_and_unsafe_local_inputs(self):
        self.terminal("fleet-secret-import.py", "../outside", success=False)
        self.assertFalse(self.state.exists())
        self.terminal("fleet-secret-import.py", "DEMO_KEY", prompts=[("Secret value (hidden)", "   ")], success=False)
        self.assertFalse(list((self.state / "secrets").iterdir()))
        (self.state / "secrets").chmod(0o777)
        self.terminal("fleet-secret-import.py", "DEMO_KEY", success=False)
        self.assertFalse(list((self.state / "secrets").iterdir()))

    def test_hidden_identity_and_configuration(self):
        command = "fleet-infisical-setup.py"
        self.terminal(
            command,
            prompts=[
                ("HTTPS origin", "https://example.invalid:8443/"),
                ("Project ID", "project"),
                ("Environment slug", ""),
                ("Secret folder", ""),
                ("client ID", "fixture"),
                ("client secret (hidden)", MARKER),
            ],
        )
        config = self.state / "infisical.json"
        identity = self.state / "infisical-credentials.json"
        self.assertEqual(
            json.loads(config.read_text()),
            {
                "projectId": "project",
                "environment": "dev",
                "url": "https://example.invalid:8443",
                "secretPath": "/",
            },
        )
        self.assertEqual(json.loads(identity.read_text()), {"clientId": "fixture", "clientSecret": MARKER})
        for path in (identity, config):
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
        identity.unlink()
        self.terminal(command, success=False)
        self.assertFalse(identity.exists())

    def test_invalid_origin_stops_before_secret_prompt(self):
        for url in [
            "http://host",
            "https://@host",
            "https://host?",
            "https://host#",
            "https://host:99999",
            "https://host/path",
            "https://[::1]suffix",
        ]:
            with self.subTest(url=url):
                self.terminal("fleet-infisical-setup.py", prompts=[("HTTPS origin", url)], success=False)
        self.assertFalse(list(self.state.iterdir()))

    def test_reject_linked_parent(self):
        target = self.home / "outside"
        target.mkdir(mode=0o755)
        before = target.stat().st_mode
        self.state.mkdir(parents=True)
        (self.state / "secrets").symlink_to(target)
        self.terminal("fleet-secret-import.py", "DEMO_KEY", success=False)
        self.assertEqual(target.stat().st_mode, before)
        self.assertFalse(list(target.iterdir()))

    def test_getpass_fallback_is_fatal(self):
        def fallback(prompt):
            enrollment.warnings.warn("fallback", enrollment.getpass.GetPassWarning)
            return MARKER

        with (
            patch.object(enrollment.sys.stdin, "isatty", return_value=True),
            patch.object(enrollment.getpass, "getpass", fallback),
            self.assertRaises(SystemExit),
        ):
            enrollment.hidden("test")

    def test_second_write_collision_rolls_back_only_our_files(self):
        (self.home / "config").write_text("existing")
        directory = os.open(self.home, os.O_RDONLY | os.O_DIRECTORY)
        try:
            with self.assertRaises(FileExistsError):
                enrollment.publish(directory, [("identity", MARKER), ("config", "new")])
        finally:
            os.close(directory)
        self.assertEqual(list(self.home.iterdir()), [self.home / "config"])
        self.assertEqual((self.home / "config").read_text(), "existing")


if __name__ == "__main__":
    unittest.main()
