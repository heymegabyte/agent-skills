"""Exercise only the shared fallback broker and its bootstrap link, offline."""

import errno
import io
import os
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
CONTROL = ROOT / "control-plane"
KEY = "SYNTHETIC_KEY"

# Only this sibling can be imported by the disposable broker. None means no
# configured provider. An exception must stop lookup before any local fallback.
PROVIDER = """\
from pathlib import Path
import os

def get(name):
    (Path.home() / "lookup").write_text(name, encoding="utf-8")
    if os.environ.get("FIXTURE_MODE") == "denied":
        raise RuntimeError("private diagnostic")
    if os.environ.get("FIXTURE_MODE") == "found":
        return "provider-marker"
    if os.environ.get("FIXTURE_MODE") == "invalid":
        return {"value": "private diagnostic"}
    return None
"""


class FleetFallback(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="fleet fallback ")
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name).resolve()
        self.root = self.home / "source"
        binaries = self.root / "bin"
        binaries.mkdir(parents=True)
        self.broker = binaries / "fleet-get-secret.py"
        shutil.copy(ROOT / "bin" / self.broker.name, self.broker)
        (binaries / "fleet-infisical.py").write_text(PROVIDER, encoding="utf-8")
        self.commands = self.home / "commands"
        self.commands.mkdir()
        (self.commands / "python3").symlink_to(sys.executable)
        self.link = self.home / ".local/bin/get-secret"
        self.lookup = self.home / "lookup"
        self.config = self.home / ".config/agent-fleet"
        self.local = self.config / "secrets" / KEY
        self.local.parent.mkdir(parents=True, mode=0o700)
        self.override = self.config / "local-secret-overrides.json"
        self.environment = {
            "HOME": str(self.home),
            "PATH": str(self.commands),
            "PYTHONDONTWRITEBYTECODE": "1",
            "PYTHONNOUSERSITE": "1",
        }

    def install(self):
        with patch.dict(os.environ, self.environment, clear=True):
            with patch.object(sys, "path", [str(CONTROL), *sys.path]):
                setup = runpy.run_path(str(CONTROL / "configure-host.py"))
                setup["install_links"](self.home, self.root)

    def check_cli(self, *args, code=0, output="", provider=None, **env):
        self.lookup.unlink(missing_ok=True)
        result = subprocess.run(
            [self.link, *args],
            cwd=self.home,
            env={**self.environment, **env},
            capture_output=True,
            text=True,
            timeout=5,
        )
        self.assertEqual(result.returncode, code)
        self.assertEqual(result.stdout, output)
        for marker in ("private diagnostic", "local-marker", "env-marker", "provider-marker"):
            self.assertNotIn(marker, result.stderr)
        called = self.lookup.read_text(encoding="utf-8") if self.lookup.exists() else None
        self.assertEqual(called, provider)

    def protect(self, path, content="local-marker\n", mode=0o600):
        path.write_text(content, encoding="utf-8")
        path.chmod(mode)

    def test_bootstrap_preserves_external_broker(self):
        external = self.commands / "get-secret"
        self.protect(external, "owner command", 0o700)
        self.install()
        self.assertFalse(os.path.lexists(self.link))
        self.assertEqual(external.read_text(encoding="utf-8"), "owner command")

    def test_bootstrap_preserves_owner_file_and_dangling_link(self):
        self.link.parent.mkdir(parents=True)
        self.protect(self.link, "owner file")
        self.install()
        self.assertFalse(self.link.is_symlink())
        self.assertEqual(self.link.read_text(encoding="utf-8"), "owner file")
        self.link.unlink()
        self.link.symlink_to("absent-owner-command")
        self.install()
        self.assertEqual(os.readlink(self.link), "absent-owner-command")

    def test_install_replay_and_argument_contract(self):
        self.install()
        self.install()
        self.assertTrue(self.link.is_symlink())
        self.assertEqual(self.link.resolve(strict=True), self.broker)
        for args in ((), ("--exists",), ("bad-key",), ("1KEY",), (KEY, "OTHER")):
            with self.subTest(args=args):
                self.check_cli(*args, code=2)
        for flag in ((), ("-e",), ("--exists",)):
            self.check_cli(*flag, KEY, code=1, provider=KEY)

    def test_environment_wins_and_presence_is_silent(self):
        self.install()
        self.protect(self.override, '["SYNTHETIC_KEY"]')
        self.protect(self.local)
        env = {KEY: "env-marker", "FIXTURE_MODE": "found"}
        self.check_cli(KEY, output="env-marker", **env)
        for flag in ("-e", "--exists"):
            self.check_cli(flag, KEY, **env)

    def test_explicit_override_requires_owner_only_regular_files(self):
        self.install()
        self.protect(self.local)
        self.protect(self.override, '["SYNTHETIC_KEY"]')
        self.check_cli(KEY, output="local-marker", FIXTURE_MODE="found")
        self.check_cli("--exists", KEY, FIXTURE_MODE="denied")
        for path in (self.local, self.override):
            path.chmod(0o644)
            self.check_cli(KEY, code=3, FIXTURE_MODE="found")
            path.chmod(0o600)
        self.protect(self.local, "")
        self.check_cli(KEY, code=3)
        self.local.unlink()
        self.check_cli(KEY, code=3)
        self.local.symlink_to(self.override)
        self.check_cli(KEY, code=3)

    def test_override_list_cannot_follow_a_symlink(self):
        self.install()
        target = self.config / "indirect.json"
        self.protect(target, '["SYNTHETIC_KEY"]')
        self.protect(self.local)
        self.override.symlink_to(target)
        self.check_cli(KEY, code=3, FIXTURE_MODE="found")

    def test_malformed_override_stops_before_provider(self):
        self.install()
        for text in ("{", "{}", "[123]", '["bad-key"]'):
            self.protect(self.override, text)
            self.check_cli(KEY, code=3, FIXTURE_MODE="found")

    def test_provider_denial_never_returns_stale_local_value(self):
        self.install()
        self.protect(self.override, '["OTHER"]')
        self.protect(self.local)
        self.check_cli(KEY, output="provider-marker", provider=KEY, FIXTURE_MODE="found")
        self.check_cli("-e", KEY, provider=KEY, FIXTURE_MODE="found")
        self.check_cli(KEY, code=3, provider=KEY, FIXTURE_MODE="denied")
        self.check_cli("--exists", KEY, code=3, provider=KEY, FIXTURE_MODE="denied")

    def test_invalid_provider_data_never_confirms_presence(self):
        self.install()
        self.protect(self.local)
        for flags in ((), ("--exists",), ("-e",)):
            self.check_cli(*flags, KEY, code=3, provider=KEY, FIXTURE_MODE="invalid")

    def test_missing_provider_module_is_not_an_unconfigured_provider(self):
        self.install()
        self.protect(self.local)
        self.broker.with_name("fleet-infisical.py").unlink()
        self.check_cli(KEY, code=3)

    def check_source(self, source):
        self.override.unlink(missing_ok=True)
        self.local.unlink(missing_ok=True)
        if source == "override":
            self.protect(self.local)
            return self.override
        if source == "selected":
            self.protect(self.override, '["SYNTHETIC_KEY"]')
        return self.local

    def test_special_files_never_disclose_or_block(self):
        self.install()
        for source in ("implicit", "selected", "override"):
            for kind in ("symlink", "dangling", "directory", "fifo"):
                with self.subTest(source=source, kind=kind):
                    path = self.check_source(source)
                    try:
                        if kind == "directory":
                            path.mkdir(mode=0o700)
                        elif kind == "fifo":
                            os.mkfifo(path, 0o600)
                        else:
                            target = self.config / kind
                            if kind == "symlink":
                                data = '["SYNTHETIC_KEY"]' if source == "override" else "local-marker"
                                self.protect(target, data)
                            path.symlink_to(target)
                        self.check_cli(KEY, code=3, provider=KEY if source == "implicit" else None)
                        self.check_cli("-e", KEY, code=3, provider=KEY if source == "implicit" else None)
                    finally:
                        if kind == "directory":
                            path.rmdir()
                        else:
                            path.unlink(missing_ok=True)

    def test_decoding_failure_does_not_disclose_partial_data(self):
        self.install()
        for source in ("implicit", "selected", "override"):
            with self.subTest(source=source):
                path = self.check_source(source)
                path.write_bytes(b"local-marker\xff")
                path.chmod(0o600)
                self.check_cli(KEY, code=3, provider=KEY if source == "implicit" else None, PYTHONUTF8="1")

    def test_dangling_selection_cannot_reach_provider(self):
        self.install()
        self.override.symlink_to("not-found")
        self.check_cli(KEY, code=3, FIXTURE_MODE="found")

    def test_verified_descriptor_survives_replacement_and_closes(self):
        self.install()
        for source in ("implicit", "selected", "override"):
            for wrong_owner in (False, True):
                with self.subTest(source=source, wrong_owner=wrong_owner):
                    path = self.check_source(source)
                    content = '["SYNTHETIC_KEY"]' if source == "override" else "local-marker"
                    self.protect(path, content, 0o400)
                    inode = path.stat().st_ino
                    real_stat = os.fstat
                    observed = []

                    def replace_after_stat(
                        fd, real_stat=real_stat, inode=inode, observed=observed, path=path, wrong_owner=wrong_owner
                    ):
                        status = real_stat(fd)
                        if status.st_ino == inode and not observed:
                            observed.append(fd)
                            path.unlink()
                            self.protect(path, "replacement-marker")
                            if wrong_owner:
                                fields = list(status)
                                fields[4] = status.st_uid + 1
                                return os.stat_result(fields)
                        return status

                    output = io.StringIO()
                    errors = io.StringIO()
                    with (
                        patch.dict(os.environ, self.environment, clear=True),
                        patch.object(sys, "argv", [str(self.link), KEY]),
                        patch.object(os, "fstat", replace_after_stat),
                        redirect_stdout(output),
                        redirect_stderr(errors),
                    ):
                        if wrong_owner:
                            with self.assertRaises(SystemExit) as stopped:
                                runpy.run_path(str(self.broker))
                            self.assertEqual(stopped.exception.code, 3)
                        else:
                            runpy.run_path(str(self.broker))
                    self.assertEqual(output.getvalue(), "" if wrong_owner else "local-marker")
                    self.assertNotIn("marker", errors.getvalue())
                    self.assertEqual(len(observed), 1)
                    with self.assertRaises(OSError) as closed:
                        real_stat(observed[0])
                    self.assertEqual(closed.exception.errno, errno.EBADF)

    def test_unconfigured_provider_permits_only_protected_local_value(self):
        self.install()
        self.protect(self.local, mode=0o644)
        self.check_cli(KEY, code=3, provider=KEY)
        self.local.chmod(0o600)
        self.check_cli(KEY, output="local-marker", provider=KEY)
        self.check_cli("-e", KEY, provider=KEY)


if __name__ == "__main__":
    unittest.main()
