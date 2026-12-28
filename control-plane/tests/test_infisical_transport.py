import importlib.util
import json
import os
import runpy
import sys
import tempfile
import unittest
from contextlib import closing, redirect_stderr, redirect_stdout
from io import BytesIO, StringIO
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "infisical_provider", Path(__file__).resolve().parents[2] / "bin/fleet-infisical.py"
)
provider = importlib.util.module_from_spec(spec)
spec.loader.exec_module(provider)


class InfisicalTransportTests(unittest.TestCase):
    def invoke(self, secret="value", login_code=0):
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            root = home / ".config/agent-fleet"
            root.mkdir(parents=True)
            creds = home / "identity.env"
            creds.write_text(
                'INFISICAL_UNIVERSAL_AUTH_CLIENT_ID="identity"\nINFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET="private-secret"\n'
            )
            creds.chmod(0o600)
            config = root / "infisical.json"
            config.write_text(
                json.dumps(
                    {
                        "url": "https://eu.infisical.com",
                        "projectId": "project",
                        "environment": "prod",
                        "credentialsFile": str(creds),
                        "transport": "cli",
                    }
                )
            )
            config.chmod(0o600)
            responses = [
                SimpleNamespace(returncode=login_code, stdout="private-access-token"),
                SimpleNamespace(returncode=0, stdout=secret),
            ]
            with (
                patch.object(provider.Path, "home", return_value=home),
                patch.object(provider.subprocess, "run", side_effect=responses) as call,
                patch.dict(os.environ, {"GITHUB_ENV": "private-command-file"}),
            ):
                value = provider.get("DEEPSEEK_API_KEY")
                for args, kwargs in call.call_args_list:
                    self.assertNotIn("private-secret", args[0])
                    self.assertNotIn("private-access-token", args[0])
                    self.assertNotIn("GITHUB_ENV", kwargs["env"])
                self.assertNotIn("INFISICAL_TOKEN", call.call_args_list[0].kwargs["env"])
                self.assertNotIn("INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET", call.call_args_list[-1].kwargs["env"])
                self.assertEqual(call.call_args_list[-1].kwargs["env"]["INFISICAL_TOKEN"], "private-access-token")
                return value

    def test_existing_identity_is_consumed_privately(self):
        self.assertEqual(self.invoke(), "value")

    def test_missing_secret_is_empty_not_provider_unconfigured(self):
        self.assertEqual(self.invoke(""), "")

    def test_auth_failure_is_closed(self):
        with self.assertRaises(ValueError):
            self.invoke(login_code=1)


class ProviderFiles(unittest.TestCase):
    def respond(self, token="test", **changes):
        secret = {"secretKey": "EXAMPLE", "secretValue": "fixture", "type": "shared", "secretValueHidden": False}
        secret.update(changes)
        self.opener.open.side_effect = [
            closing(BytesIO(json.dumps(data).encode())) for data in [{"accessToken": token}, {"secret": secret}]
        ]

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        home = Path(temp.name)
        root = home / ".config/agent-fleet"
        root.mkdir(parents=True)
        self.config = root / "infisical.json"
        self.identity = root / "infisical-credentials.json"
        self.enterContext(patch.object(provider.Path, "home", return_value=home))
        self.opener = self.enterContext(patch.object(provider, "build_opener")).return_value
        self.enterContext(patch.object(provider.subprocess, "run", side_effect=AssertionError("unexpected CLI")))

    def write_config(self):
        self.config.write_text(
            json.dumps({"url": "https://example.invalid", "projectId": "project", "environment": "dev"})
        )
        self.identity.write_text(json.dumps({"clientId": "test", "clientSecret": "fixture"}))
        self.config.chmod(0o600)
        self.identity.chmod(0o600)

    def test_dangling_configuration_is_an_error(self):
        self.assertIsNone(provider.get("EXAMPLE"))
        self.config.symlink_to("missing")
        with self.assertRaises((OSError, ValueError)):
            provider.get("EXAMPLE")
        self.opener.open.assert_not_called()

    def test_descriptor_read_survives_replacement(self):
        self.write_config()
        original = self.identity.read_text()
        real_stat = os.fstat
        seen = []

        def swap(fd):
            info = real_stat(fd)
            if not seen:
                seen.append(fd)
                self.identity.unlink()
                self.identity.write_text("replacement")
            return info

        with patch.object(os, "fstat", swap):
            self.assertEqual(provider.protected(self.identity), original)
        self.assertEqual(len(seen), 1)
        with self.assertRaises(OSError):
            real_stat(seen[0])

    def test_invalid_settings_stop_before_authentication(self):
        self.write_config()
        config = json.loads(self.config.read_text())
        for change in [
            {"url": "https://@host"},
            {"url": "https://host?"},
            {"url": "https://host#"},
            {"url": "https://host:99999"},
            {"url": "https://[::1]suffix"},
            {"url": "https://host///"},
            {"transport": "clii"},
            {"environment": " "},
            {"projectId": 42},
            {"secretPath": "relative"},
        ]:
            with self.subTest(change=change):
                self.config.write_text(json.dumps({**config, **change}))
                with self.assertRaises(ValueError):
                    provider.get("EXAMPLE")
                self.opener.open.assert_not_called()

    def test_direct_response_requires_requested_visible_shared_key(self):
        self.write_config()
        for change in [
            {"secretKey": "OTHER"},
            {"secretKey": None},
            {"type": "personal"},
            {"secretValueHidden": True},
            {"secretValueHidden": 0},
            {"secretValueHidden": None},
        ]:
            with self.subTest(change=change):
                self.respond(**change)
                with self.assertRaises(ValueError) as error:
                    provider.get("EXAMPLE")
                self.assertNotIn("fixture", str(error.exception))
        self.respond(secretPath="/imported", secretValue="  fixture  ")
        self.assertEqual(provider.get("EXAMPLE"), "  fixture  ")

    def test_unconfirmed_direct_lookup_cannot_reach_local_fallback_or_confirm_presence(self):
        self.write_config()
        stale = self.config.parent / "secrets" / "EXAMPLE"
        stale.parent.mkdir()
        stale.write_text("stale-marker")
        stale.chmod(0o600)
        broker = Path(provider.__file__).with_name("fleet-get-secret.py")
        for flags in ([], ["-e"], ["--exists"]):
            self.respond(secretKey="OTHER", secretValue="private-marker")
            output, errors = StringIO(), StringIO()
            with (
                patch.dict(os.environ, {}, clear=True),
                patch.object(sys, "argv", [str(broker), *flags, "EXAMPLE"]),
                patch("urllib.request.build_opener", return_value=self.opener),
                redirect_stdout(output),
                redirect_stderr(errors),
                self.assertRaises(SystemExit) as exit_status,
            ):
                runpy.run_path(str(broker), run_name="__main__")
            self.assertEqual(exit_status.exception.code, 3)
            self.assertEqual(output.getvalue(), "")
            self.assertNotIn("marker", errors.getvalue())
        self.assertEqual(self.opener.open.call_count, 6)

    def test_malformed_response_never_means_unconfigured(self):
        self.write_config()
        for token, value in [("", "value"), ("test", None), ("test", 42)]:
            self.respond(token=token, secretValue=value)
            with self.assertRaises(ValueError):
                provider.get("EXAMPLE")

    def test_valid_response_and_private_file_requirements(self):
        self.write_config()
        for path in (self.config, self.identity):
            path.chmod(0o644)
            with self.assertRaises(ValueError):
                provider.get("EXAMPLE")
            path.chmod(0o600)
        self.opener.open.assert_not_called()
        self.respond()
        self.assertEqual(provider.get("EXAMPLE"), "fixture")
        login, lookup = self.opener.open.call_args_list
        self.assertIsNone(login.args[0].get_header("Authorization"))
        self.assertEqual(lookup.args[0].get_header("Authorization"), "Bearer test")


if __name__ == "__main__":
    unittest.main()
