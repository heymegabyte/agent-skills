import importlib.util
import json
import os
import tempfile
import unittest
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

    def test_malformed_response_never_means_unconfigured(self):
        self.write_config()
        from contextlib import closing
        from io import BytesIO

        for token, value in [("", "value"), ("test", None), ("test", 42)]:
            self.opener.open.side_effect = [
                closing(BytesIO(json.dumps(data).encode()))
                for data in [{"accessToken": token}, {"secret": {"secretValue": value}}]
            ]
            with self.assertRaises(ValueError):
                provider.get("EXAMPLE")

    def test_valid_response_and_private_file_requirements(self):
        from contextlib import closing
        from io import BytesIO

        self.write_config()
        for path in (self.config, self.identity):
            path.chmod(0o644)
            with self.assertRaises(ValueError):
                provider.get("EXAMPLE")
            path.chmod(0o600)
        self.opener.open.assert_not_called()
        self.opener.open.side_effect = [
            closing(BytesIO(json.dumps(data).encode()))
            for data in [{"accessToken": "test"}, {"secret": {"secretValue": "fixture"}}]
        ]
        self.assertEqual(provider.get("EXAMPLE"), "fixture")
        login, lookup = self.opener.open.call_args_list
        self.assertIsNone(login.args[0].get_header("Authorization"))
        self.assertEqual(lookup.args[0].get_header("Authorization"), "Bearer test")


if __name__ == "__main__":
    unittest.main()
