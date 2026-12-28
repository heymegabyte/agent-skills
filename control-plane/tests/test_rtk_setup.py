"""Verify RTK activation and catalog contracts in disposable profiles."""

import hashlib
import io
import json
import os
import platform
import runpy
import subprocess
import sys
import tarfile
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from functools import partial
from pathlib import Path
from threading import Barrier
from unittest.mock import MagicMock, patch
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[2]
INSTALLER = ROOT / "bootstrap/install-rtk.py"


def fixture_release(root, version):
    cache = root / version
    cache.mkdir()
    target = "fixture"
    archive = cache / f"rtk-oss-{target}.tar.gz"
    data = f"#!/bin/sh\nprintf 'rtk {version}\\n'\n".encode()
    with tarfile.open(archive, "w:gz") as bundle:
        member = tarfile.TarInfo("rtk")
        member.mode = 0o755
        member.size = len(data)
        bundle.addfile(member, io.BytesIO(data))
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    install = runpy.run_path(str(INSTALLER))["install"]
    release = version, "0" * 40, {(platform.system(), platform.machine()): (target, digest)}
    return cache, f"{version}-{digest}", partial(install, release=release)


def committed(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, timeout=10)


class RtkSetupTests(unittest.TestCase):
    def setUp(self):
        home = self.enterContext(tempfile.TemporaryDirectory(prefix="rtk profile "))
        self.enterContext(
            patch.dict(
                os.environ,
                {
                    "HOME": home,
                    "PATH": os.defpath,
                    "GIT_CONFIG_GLOBAL": os.devnull,
                    "GIT_CONFIG_NOSYSTEM": "1",
                    "GIT_NO_LAZY_FETCH": "1",
                },
                clear=True,
            )
        )
        self.enterContext(patch.object(sys, "path", [str(ROOT / "control-plane"), *sys.path]))
        self.enterContext(patch("socket.create_connection", side_effect=AssertionError("unexpected network call")))
        self.enterContext(redirect_stdout(io.StringIO()))

    def test_offline_archive_never_fetches_missing_or_corrupt_data(self):
        fetch = runpy.run_path(str(INSTALLER))["archive_for"]
        with tempfile.TemporaryDirectory() as directory, patch("urllib.request.urlopen") as download:
            cache = Path(directory)
            archive = cache / "fixture.tar.gz"
            digest = hashlib.sha256(b"expected").hexdigest()
            with self.assertRaises(FileNotFoundError):
                fetch(cache, archive.name, digest, True)
            archive.write_bytes(b"corrupt")
            with self.assertRaisesRegex(ValueError, "checksum mismatch"):
                fetch(cache, archive.name, digest, True)
            self.assertEqual(archive.read_bytes(), b"corrupt")
            download.assert_not_called()

    def test_stale_activation_cannot_displace_a_concurrent_winner(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            prefix = root / "prefix"
            cache, prior, initial = fixture_release(root, "1.0.0")
            initial(prefix, cache, True)
            releases = [fixture_release(root, version) for version in ("1.1.0", "1.2.0")]
            barrier = Barrier(2, timeout=10)

            def activate(release):
                cache, pin, install = release
                # Both installers must clear preflight before either can acquire the activation lock.
                namespace = install.func.__globals__
                archive_for = namespace["archive_for"]

                def after_preflight(*args, **kwargs):
                    barrier.wait()
                    return archive_for(*args, **kwargs)

                try:
                    with patch.dict(namespace, {"archive_for": after_preflight}):
                        install(prefix, cache, True, replace_managed_from=prior)
                except ValueError as error:
                    self.assertRegex(str(error), "does not match the expected pin|^RTK activation lock is busy[.]")
                    return None
                return pin

            with ThreadPoolExecutor(max_workers=2) as pool:
                results = list(pool.map(activate, releases))
            winners = [result for result in results if result is not None]
            self.assertEqual(len(winners), 1)
            active = (prefix / "bin/rtk").resolve(strict=True)
            self.assertEqual(active, (prefix / "share/emdash-rtk" / winners[0] / "rtk").resolve(strict=True))

            loser_cache, _, loser_install = releases[results.index(None)]
            with self.assertRaisesRegex(ValueError, "does not match the expected pin"):
                loser_install(prefix, loser_cache, True, replace_managed_from=prior)
            self.assertEqual(active.resolve(strict=True), (prefix / "bin/rtk").resolve(strict=True))

    def test_expired_release_redirect_retries_once_and_verifies_the_archive(self):
        archive_for = runpy.run_path(str(INSTALLER))["archive_for"]
        payload = b"release fixture"
        digest = hashlib.sha256(payload).hexdigest()
        name = "rtk-oss-fixture.tar.gz"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            expired_body = io.BytesIO(b"expired release redirect")
            expired = HTTPError("https://github.com/", 618, "jwt:expired", None, expired_body)
            with patch("urllib.request.urlopen", side_effect=[expired, io.BytesIO(payload)]) as download:
                path = archive_for(root / "verified", name, digest, False)
                self.assertEqual(path.read_bytes(), payload)
                first, second = (call.args[0] for call in download.call_args_list)
                self.assertTrue(second.startswith(first + "?rtk_retry="))
                self.assertTrue(expired_body.closed)
            expired_body = io.BytesIO(b"expired release redirect")
            expired = HTTPError("https://github.com/", 618, "jwt:expired", None, expired_body)
            with patch("urllib.request.urlopen", side_effect=[expired, io.BytesIO(b"wrong")]) as download:
                with self.assertRaisesRegex(ValueError, "checksum mismatch"):
                    archive_for(root / "unverified", name, digest, False)
                self.assertEqual(download.call_count, 2)
                self.assertTrue(expired_body.closed)
                self.assertFalse((root / "unverified" / name).exists())

    def test_filter_trust_probe_compares_the_selected_path_and_current_digest(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_filter_trust"]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            binary = root / "rtk"
            listing = root / "listing"
            binary.write_text('#!/bin/sh\n[ "$*" = "trust --list" ] && cat listing\n')
            binary.chmod(0o700)
            self.assertEqual(inspect(root, str(binary))["state"], "absent")
            source = root / ".rtk/filters.toml"
            source.parent.mkdir()
            source.write_text("schema_version = 1\n")
            digest = hashlib.sha256(source.read_bytes()).hexdigest()
            entry = f" (trusted 2026-11-30)\n    sha256:{digest}\n"
            listing.write_text(f"Trusted filters:\n  {source}.other{entry}")
            self.assertEqual(inspect(root, str(binary))["state"], "untrusted")
            listing.write_text(f"Trusted filters:\n  {source}{entry}")
            self.assertEqual(inspect(root, str(binary)), {"state": "trusted", "sha256": digest})
            source.write_text("schema_version = 1\n# edit\n")
            self.assertEqual(inspect(root, str(binary))["state"], "drifted")
            listing.write_text("Unknown listing format\n")
            self.assertEqual(inspect(root, str(binary))["state"], "degraded")

    def test_recovery_root_probe_preserves_existing_data_and_rejects_nonprivate_roots(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_recovery_root"]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            existing = root / "existing"
            existing.write_bytes(b"unchanged")
            self.assertEqual(inspect(root)["state"], "verified")
            self.assertEqual(list(root.iterdir()), [existing])
            self.assertEqual(existing.read_bytes(), b"unchanged")
            self.assertEqual(inspect(root / "missing")["state"], "degraded")
            self.assertFalse((root / "missing").exists())
            linked = root / "linked"
            linked.symlink_to(root, target_is_directory=True)
            self.assertEqual(inspect(linked)["state"], "degraded")
            root.chmod(0o755)
            self.assertEqual(inspect(root)["state"], "degraded")

    def test_runtime_path_checks_the_verified_binary_without_exporting_environment(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_runtime_binary"]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            rtk = root / "rtk"
            rtk.write_text("#!/bin/sh\nexit 0\n")
            rtk.chmod(0o700)
            environ = root / "environ"
            environ.write_bytes(b"PRIVATE_VALUE=sentinel\0PATH=" + os.fsencode(root) + b"\0")
            self.assertEqual(inspect(environ, str(rtk)), {"state": "verified"})
            self.assertEqual(inspect(environ, str(root / "another-rtk")), {"state": "drifted"})
            environ.write_bytes(b"PATH=/bin\0PATH=/bin\0")
            self.assertEqual(inspect(environ, str(rtk))["state"], "unqualified")
            environ.write_bytes(b"X" * (1024 * 1024 + 1))
            self.assertEqual(inspect(environ, str(rtk))["state"], "unavailable")
            environ.write_bytes(b"PATH=relative:/bin\0")
            self.assertEqual(inspect(environ, str(rtk))["state"], "unqualified")

    def test_gateway_runtime_pin_reports_drift_without_environment_values(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_openclaw"]
        base = Path.home() / ".local/share/emdash-rtk-openclaw"
        candidate, prior = "a" * 40, "b" * 40
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config, environ = root / "config.json", root / "environ"
            config.write_text(
                json.dumps(
                    {
                        "plugins": {
                            "load": {
                                "paths": [
                                    str(base / candidate / "control-plane/openclaw-fleet"),
                                ]
                            }
                        }
                    }
                )
            )
            environ.write_bytes(b"PRIVATE_VALUE=sentinel\0EMDASH_RTK_RUNTIME_ROOT=" + os.fsencode(base / prior) + b"\0")
            self.assertEqual(
                inspect(config, environ),
                {
                    "state": "drifted",
                    "plugin_revision": candidate,
                    "runtime_revision": prior,
                },
            )
            environ.write_bytes(b"EMDASH_RTK_RUNTIME_ROOT=" + os.fsencode(base / candidate) + b"\0")
            self.assertEqual(inspect(config, environ)["state"], "aligned")
            environ.write_bytes(b"PRIVATE_VALUE=sentinel\0")
            self.assertEqual(inspect(config, environ)["state"], "unqualified")
            environ.unlink()
            self.assertEqual(inspect(config, environ)["state"], "unavailable")

    def test_stage_switch_and_rollback_preserve_managed_binary(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            prefix = root / "prefix"
            prior_cache, prior, install_prior = fixture_release(root, "1.2.1")
            next_cache, candidate, install_candidate = fixture_release(root, "1.3.0")
            active = prefix / "bin/rtk"

            install_prior(prefix, prior_cache, True)
            original = os.readlink(active)
            install_candidate(prefix, next_cache, True, stage_only=True)
            self.assertEqual(os.readlink(active), original)
            with self.assertRaises(ValueError):
                install_candidate(prefix, next_cache, True, replace_managed_from="9.9.9-" + "0" * 64)

            def activate():
                install_candidate(prefix, next_cache, True, replace_managed_from=prior)

            with ThreadPoolExecutor(max_workers=2) as pool:
                outcomes = [pool.submit(activate), pool.submit(activate)]
            self.assertTrue(any(outcome.exception() is None for outcome in outcomes))
            for outcome in outcomes:
                try:
                    outcome.result()
                except ValueError as error:
                    self.assertTrue(str(error).startswith("RTK activation lock is busy."))
            self.assertIn(candidate, os.readlink(active))
            activate()
            self.assertIn(candidate, os.readlink(active))
            install_prior(prefix, prior_cache, True, replace_managed_from=candidate)
            self.assertEqual(os.readlink(active), original)
            self.assertTrue((prefix / "share/emdash-rtk" / candidate / "rtk").is_file())

    def test_claude_native_artifact_probe_uses_runtime_permission_guard(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_claude_native_artifact"]
        with tempfile.TemporaryDirectory() as directory:
            config = Path(directory)
            project = config / "projects" / "fixture-project"
            results = project / "12345678-1234-1234-1234-123456789abc" / "tool-results"
            results.mkdir(parents=True, mode=0o700)
            artifact = results / "test.txt"
            artifact.write_bytes(b"private Bash stdout\n")
            artifact.chmod(0o600)
            project.chmod(0o775)
            with patch.dict(os.environ, {"CLAUDE_CONFIG_DIR": str(config.resolve())}):
                artifact = artifact.resolve()
                result = inspect(artifact)
                self.assertEqual(result["state"], "unavailable")
                self.assertIn("permissions", result["reason"])
                project.chmod(0o755)
                self.assertEqual(
                    inspect(artifact),
                    {
                        "state": "verified",
                        "scope": "selected-native-claude-artifact",
                        "bytes": 20,
                    },
                )

    def test_claude_doctor_recognizes_linux_managed_bundle(self):
        import shlex

        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_claude"]
        revision = "a" * 40
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            profile = home / "settings.json"
            target = home / ".local/share/emdash-rtk-claude-bundles" / revision / "control-plane/rtk-claude.py"
            target.parent.mkdir(parents=True)
            target.touch()
            binary = Path(sys.executable).resolve()
            command = shlex.join(
                [str(binary), "-B", str(target), "--rtk", str(binary), "--store-root", str(home / "recovery")]
            )
            profile.write_text(
                json.dumps(
                    {
                        "hooks": {
                            "PostToolUse": [
                                {
                                    "matcher": "Bash",
                                    "hooks": [{"type": "command", "command": command}],
                                }
                            ]
                        }
                    }
                )
            )
            with patch.object(Path, "home", return_value=home):
                result = inspect(profile, str(binary))
            self.assertEqual(result["state"], "configured")
            self.assertEqual(result["declared_bundle_revision"], revision)
            self.assertEqual(result["bundle_layout"], "emdash-rtk-claude-bundles")

    def test_bundle_integrity_detects_valid_declaration_with_modified_bytes(self):
        doctor = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))
        revision = committed("rev-parse", "--verify", "HEAD").decode("ascii").strip()
        with tempfile.TemporaryDirectory() as directory:
            bundle = Path(directory)
            for name in doctor["BUNDLE_FILES"]["claude"]:
                content = committed("cat-file", "blob", f"{revision}:control-plane/{name}")
                (bundle / name).write_bytes(content)
            verify = doctor["verify_bundle"]
            self.assertEqual(verify("claude", revision, bundle)["state"], "verified")
            (bundle / "rtk_output.py").write_bytes(b"old adapter")
            self.assertEqual(
                verify("claude", revision, bundle),
                {
                    "state": "drift",
                    "files": 3,
                    "mismatches": ["rtk_output.py"],
                },
            )

    def test_gateway_bundle_integrity_includes_nested_and_shared_files(self):
        doctor = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))
        revision = committed("rev-parse", "--verify", "HEAD").decode("ascii").strip()
        journal = doctor["GATEWAY_JOURNAL"]
        files = (*doctor["BUNDLE_FILES"]["openclaw_runtime"], *doctor["context_bundle_files"](revision), journal)
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for path in files:
                target = root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(committed("cat-file", "blob", f"{revision}:{path}"))
                mode = committed("ls-tree", revision, "--", path).split()[0]
                target.chmod(0o700 if mode == b"100755" else 0o600)
            verify = doctor["verify_bundle"]
            self.assertEqual(verify("openclaw_runtime", revision, root)["state"], "verified")
            context_files = doctor["context_bundle_files"](revision)
            if context_files:
                graph = root / "bin/context-graph-mcp.ts"
                graph_bytes = graph.read_bytes()
                graph.unlink()
                self.assertEqual(
                    verify("openclaw_runtime", revision, root),
                    {
                        "state": "drift",
                        "files": len(files),
                        "mismatches": ["bin/context-graph-mcp.ts"],
                    },
                )
                graph.write_bytes(graph_bytes)
                graph.chmod(0o600)
            journal_path = root / journal
            journal_bytes = journal_path.read_bytes()
            journal_path.unlink()
            self.assertEqual(
                verify("openclaw_runtime", revision, root),
                {
                    "state": "drift",
                    "files": len(files),
                    "mismatches": [journal],
                },
            )
            journal_path.write_bytes(journal_bytes)
            launcher = root / "control-plane/openclaw-fleet/cli.mjs"
            launcher.chmod(0o600)
            self.assertEqual(
                verify("openclaw_runtime", revision, root),
                {
                    "state": "drift",
                    "files": len(files),
                    "mismatches": ["control-plane/openclaw-fleet/cli.mjs"],
                },
            )
            launcher.unlink()
            (root / "policies/operational-prompt-hydration.md").write_bytes(b"changed")
            self.assertEqual(
                verify("openclaw_runtime", revision, root),
                {
                    "state": "drift",
                    "files": len(files),
                    "mismatches": ["control-plane/openclaw-fleet/cli.mjs", "policies/operational-prompt-hydration.md"],
                },
            )

    def test_opencode_jsonc_profile_preserves_strings_and_recognizes_plugin(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_opencode"]
        uri = (ROOT / "control-plane/rtk-opencode.mjs").as_uri()
        with tempfile.TemporaryDirectory() as directory:
            profile = Path(directory) / "opencode.jsonc"
            profile.write_text(
                "{ // config comment\n"
                '"provider": {"example": "https://example.com/path/*literal*/"},\n'
                f'"plugin": [{json.dumps(uri)}, /* trailing comma */],\n'
                "}"
            )
            self.assertEqual(inspect(profile)["state"], "configured")
            report = inspect(profile)
            self.assertFalse(report["private_store_observed"])
            self.assertFalse(report["disabled_in_probe_environment"])
            with patch.dict(os.environ, {"EMDASH_RTK_STORE": directory, "RTK_DISABLED": "1"}):
                overridden = inspect(profile)
                self.assertTrue(overridden["private_store_observed"])
                self.assertTrue(overridden["disabled_in_probe_environment"])
            strict = profile.with_suffix(".json")
            strict.write_bytes(profile.read_bytes())
            self.assertEqual(inspect(strict)["state"], "degraded")
            profile.write_text('{"plugin": [ /* unclosed comment }')
            self.assertEqual(inspect(profile)["state"], "degraded")

    def test_opencode_runtime_reports_resolved_bash_rule_without_config_values(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_opencode_runtime"]
        with tempfile.TemporaryDirectory() as directory:
            executable = Path(directory) / "opencode"
            self.assertEqual(inspect(str(executable))["state"], "unavailable")
            executable.write_text("""#!/bin/sh
test "$1 $2" = "debug config" || exit 1
echo '{"permission":{"*":"deny","bash":"allow"},"plugin":["file:///private/emdash-rtk-profile.js"],"provider":{"secret":"private"}}'
""")
            executable.chmod(0o700)
            self.assertEqual(
                inspect(str(executable)),
                {
                    "state": "resolved",
                    "bash_rule": "allow",
                    "rtk_plugin_referenced": True,
                },
            )
            executable.write_text("#!/bin/sh\necho '{}'\n")
            self.assertEqual(
                inspect(str(executable)),
                {
                    "state": "resolved",
                    "bash_rule": "undeclared",
                    "rtk_plugin_referenced": False,
                },
            )

    def test_opencode_runtime_respects_last_matching_tool_and_command_rule(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_opencode_runtime"]
        cases = [
            ({"bash": "allow", "*": "deny"}, "deny"),
            ({"*": "deny", "b?sh": "allow"}, "allow"),
            ({"*": "deny", "bash *": "ask"}, "ask"),
            ({"bash": "allow", "bash *": "deny"}, "deny"),
            ({"bash": {"*": "deny", "private command": "ask"}}, "scoped"),
            ({"bash": {"private command": "ask", "*": "deny"}}, "deny"),
            ({"*": "deny", "bash": {}}, "deny"),
            ({"read": "allow"}, "undeclared"),
        ]
        with tempfile.TemporaryDirectory() as directory:
            executable = Path(directory) / "opencode"
            for permission, expected in cases:
                with self.subTest(permission=permission):
                    config = json.dumps({"permission": permission})
                    executable.write_text(f"#!/bin/sh\ncat <<'JSON'\n{config}\nJSON\n")
                    executable.chmod(0o700)
                    self.assertEqual(
                        inspect(str(executable)),
                        {
                            "state": "resolved",
                            "bash_rule": expected,
                            "rtk_plugin_referenced": False,
                        },
                    )

    def test_codex_runtime_distinguishes_known_boundary_from_unqualified_version(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_codex"]
        with tempfile.TemporaryDirectory() as directory:
            executable = Path(directory) / "codex"
            self.assertEqual(inspect(str(executable))["state"], "unavailable")
            for version, boundary in (
                ("0.172.0", "unsupported"),
                ("0.173.0", "unsupported"),
                ("0.175.0-alpha.4", "unsupported"),
                ("0.175.0-alpha.2", "unsupported"),
                ("0.175.0-alpha.5", "unsupported"),
                ("0.175.0-alpha.6", "unsupported"),
                ("0.175.0-alpha.7", "unsupported"),
                ("0.175.0-alpha.8", "unsupported"),
                ("0.175.0-alpha.9", "unqualified"),
                ("8.9.10", "unqualified"),
            ):
                executable.write_text(f'#!/bin/sh\ntest "$1" = --version || exit 1\necho "codex-cli {version}"\n')
                executable.chmod(0o700)
                self.assertEqual(
                    inspect(str(executable)),
                    {
                        "state": "version-detected",
                        "version": version,
                        "automatic_boundary": boundary,
                    },
                )

    def test_codex_prompt_check_exports_only_startup_classification(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_codex_prompt"]
        with tempfile.TemporaryDirectory() as directory:
            executable = Path(directory) / "codex"
            self.assertEqual(inspect(str(executable))["state"], "unavailable")
            executable.write_text(
                '#!/bin/sh\ntest "$1 $2" = "debug prompt-input" || exit 1\n'
                'test -d .git && test -n "$CODEX_SQLITE_HOME" || exit 1\n'
                'printf \'["private prompt", "%s"]\\n\' "$3"\n'
            )
            executable.chmod(0o700)
            self.assertEqual(inspect(str(executable)), {"state": "rendered", "scope": "local-prompt"})
            executable.write_text('#!/bin/sh\necho "private invalid output"\n')
            self.assertEqual(inspect(str(executable))["state"], "unavailable")

    def test_codex_structured_prompt_must_match_the_user_message(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_codex_prompt"]
        with tempfile.TemporaryDirectory() as directory:
            executable = Path(directory) / "codex"
            for role, kind, expected in (
                ("user", "input_text", "rendered"),
                ("assistant", "input_text", "unavailable"),
                ("user", "output_text", "unavailable"),
            ):
                with self.subTest(role=role, kind=kind):
                    part = {"type": kind, "text": "EMDASH_RTK_DOCTOR_PROMPT"}
                    payload = [{"type": "message", "role": role, "content": [part]}]
                    executable.write_text(f"#!/bin/sh\ncat <<'JSON'\n{json.dumps(payload)}\nJSON\n")
                    executable.chmod(0o700)
                    result = inspect(str(executable))
                    self.assertEqual(result["state"], expected)
                    self.assertNotIn(part["text"], json.dumps(result))

    def test_paperclip_projection_preserves_usage_when_bash_count_is_zero(self):
        project = runpy.run_path(str(ROOT / "control-plane/rtk-paperclip-opencode-receipt.py"))["project"]
        identifier = "4f3e6640-7ba7-41d5-b3f0-732bc1840499"
        relative = Path(identifier) / identifier / f"{identifier}.ndjson"
        event = {
            "type": "step_finish",
            "part": {
                "sessionID": "session",
                "id": "step",
                "tokens": {"input": 4, "output": 1, "reasoning": 0, "total": 7, "cache": {"read": 2, "write": 0}},
            },
        }
        data = (json.dumps({"stream": "stdout", "chunk": json.dumps(event)}) + "\n").encode()
        row = {
            "run_id": identifier,
            "company_id": identifier,
            "agent_id": identifier,
            "status": "succeeded",
            "log_ref": str(relative),
            "log_bytes": len(data),
            "log_sha256": hashlib.sha256(data).hexdigest(),
            "model_route": "deepseek/deepseek-chat",
            "start_ns": "1796217015894152384",
            "duration_ms": 100,
        }
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            log = root / relative
            log.parent.mkdir(parents=True)
            log.touch(mode=0o600)
            log.write_bytes(data)
            receipt = project(row, root)
            self.assertEqual(receipt["observations"]["bash_tool_events"], 0)
            self.assertEqual(receipt["provider_usage"]["observed_steps"], 1)
            self.assertEqual(receipt["provider_usage"]["cache_read"], 2)
            with self.assertRaises(ValueError):
                project({**row, "log_sha256": "0" * 64}, root)

    def test_paperclip_cloud_keeps_each_approved_configured_route(self):
        module = runpy.run_path(str(ROOT / "control-plane/rtk-opencode-graph-cloud.py"))
        run_id = "4f3e6640-7ba7-41d5-b3f0-732bc1840499"
        row = {
            "run_id": run_id,
            "trace_id": hashlib.sha256(f"paperclip-opencode-rtk:{run_id}".encode()).hexdigest()[:32],
            "start_ns": "1796217015894152384",
            "duration_ms": 123,
            "exit_code": 0,
            "observations": dict.fromkeys(module["SCHEMA"]["COUNTERS"], 0),
            "provider_usage": None,
            "raw_output": "private-marker",
        }
        for route in ("litellm/deepseek-v4-pro", "litellm/deepseek-flash", "deepseek/deepseek-chat"):
            with self.subTest(route=route):
                projection = module["validated"]({**row, "configured_model_route": route}, paperclip=True)
                payload = module["otlp"](projection, paperclip=True)
                self.assertIn(route.encode(), payload)
                self.assertNotIn(b"private-marker", payload)
                self.assertNotIn(b'"fleet.model_route"', payload)
        with self.assertRaises(ValueError):
            module["validated"]({**row, "configured_model_route": "other/unknown"}, paperclip=True)

    def test_cloud_readback_retries_once_without_retrying_ingestion(self):
        request = runpy.run_path(str(ROOT / "control-plane/rtk-opencode-graph-cloud.py"))["cloud_request"]
        opener = MagicMock()
        response = MagicMock()
        response.__enter__.return_value.status = 200
        response.__enter__.return_value.read.return_value = b'{"data":[]}'
        opener.open.side_effect = [TimeoutError(), response]
        with patch("urllib.request.build_opener", return_value=opener), patch("time.sleep"):
            self.assertEqual(request({}, "/readback"), {"data": []})
            self.assertEqual(opener.open.call_count, 2)
            opener.reset_mock()
            opener.open.side_effect = [TimeoutError(), response]
            with self.assertRaises(TimeoutError):
                request({}, "/ingest", b"{}")
            self.assertEqual(opener.open.call_count, 1)

    def test_readback_requires_exactly_one_matching_observation(self):
        lookup = runpy.run_path(str(ROOT / "control-plane/rtk-opencode-graph-cloud.py"))["observation_exists"]
        trace = "a" * 32
        match = {"id": trace[:16], "traceId": trace}
        request = MagicMock()
        with patch.dict(lookup.__globals__, {"cloud_request": request}):
            request.return_value = {"data": []}
            self.assertFalse(lookup({}, trace))
            request.return_value = {"data": [match]}
            self.assertTrue(lookup({}, trace))
            for rows in ([match, match], [{**match, "traceId": "b" * 32}], [{**match, "id": "c" * 16}]):
                with (
                    self.subTest(rows=rows),
                    self.assertRaisesRegex(ValueError, "unexpected Cloud observation identity"),
                ):
                    request.return_value = {"data": rows}
                    lookup({}, trace)

    def test_graph_cloud_delivery_does_not_repeat_pending_submission(self):
        import sqlite3

        module = runpy.run_path(str(ROOT / "control-plane/rtk-opencode-graph-cloud.py"))
        deliver = module["deliver"]
        row = module["validated"](
            {
                "run_id": "4f3e6640-7ba7-41d5-b3f0-732bc1840499",
                "trace_id": "a" * 32,
                "start_ns": "1796217015894152384",
                "duration_ms": 123,
                "exit_code": 0,
                "policy_sha256": "b" * 64,
                "rtk_version": "1.2.1",
                "model_route": module["ROUTE"],
                "observations": dict.fromkeys(module["SCHEMA"]["COUNTERS"], 0),
                "provider_usage": None,
                "raw_output": "private-marker",
            }
        )
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.execute("CREATE TABLE attempts (trace TEXT PRIMARY KEY)")
        with patch.dict(
            deliver.__globals__,
            {
                "observation_exists": lambda headers, trace: False,
                "cloud_request": lambda *args: self.fail("check-only attempted submission"),
            },
        ):
            self.assertEqual(deliver([row], {}, db, True), {"would_submit": 1})

        requests = []
        with patch.dict(
            deliver.__globals__,
            {
                "observation_exists": lambda headers, trace: False,
                "cloud_request": lambda *args: requests.append(args) or {},
            },
        ):
            self.assertEqual(deliver([row], {}, db, False), {"submitted": 1})
            self.assertEqual(deliver([row], {}, db, False), {"pending_readback": 1})
        self.assertEqual(len(requests), 1)
        self.assertNotIn(b"private-marker", requests[0][2])

        rejected = {**row, "trace_id": "d" * 32}
        request = MagicMock(return_value={"partialSuccess": {"rejectedSpans": "1"}})
        with patch.dict(
            deliver.__globals__, {"observation_exists": lambda headers, trace: False, "cloud_request": request}
        ):
            with self.assertRaisesRegex(ValueError, "Cloud rejected receipt"):
                deliver([rejected], {}, db, False)
            self.assertEqual(deliver([rejected], {}, db, False), {"pending_readback": 1})
            request.assert_called_once()

        uncertain = {**row, "trace_id": "c" * 32}

        def time_out(*args):
            raise TimeoutError

        with patch.dict(
            deliver.__globals__,
            {
                "observation_exists": lambda headers, trace: False,
                "cloud_request": time_out,
            },
        ):
            with self.assertRaises(TimeoutError):
                deliver([uncertain], {}, db, False)
        with patch.dict(
            deliver.__globals__,
            {
                "observation_exists": lambda headers, trace: False,
                "cloud_request": lambda *args: self.fail("ambiguous submission was repeated"),
            },
        ):
            self.assertEqual(deliver([uncertain], {}, db, False), {"pending_readback": 1})

    def test_paperclip_opencode_log_reports_only_private_stdout_aggregates(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_paperclip_opencode_log"]
        with tempfile.TemporaryDirectory() as directory:
            log = Path(directory) / "heartbeat.ndjson"
            receipt = {"classification": "filtered", "rawBytes": 500, "presentedBytes": 30, "presentationMs": 1}
            event = {
                "type": "tool_use",
                "part": {
                    "sessionID": "private-session",
                    "id": "tool-one",
                    "tool": "bash",
                    "state": {
                        "metadata": {"emdashRtk": receipt},
                        "input": {"command": "private-command | private-pipe"},
                    },
                },
            }
            step = {
                "type": "step_finish",
                "part": {
                    "sessionID": "private-session",
                    "id": "private-provider-step",
                    "tokens": {
                        "input": 50,
                        "output": 10,
                        "reasoning": 2,
                        "total": 60,
                        "cache": {"read": 8, "write": 0},
                    },
                },
            }
            incomplete = {
                "type": "step_finish",
                "part": {
                    "sessionID": "private-session",
                    "id": "private-incomplete-step",
                },
            }
            combined = "\n".join(
                ("non-JSON launcher notice", json.dumps(event), json.dumps(step), json.dumps(incomplete), "")
            )
            midpoint = combined.index("private-command") + 4
            rows = [
                {"stream": "stdout", "chunk": combined[:midpoint]},
                {"stream": "stderr", "chunk": "interleaved launcher diagnostic"},
                {"stream": "stdout", "chunk": combined[midpoint:]},
            ] * 2
            rows.append(
                {
                    "stream": "stderr",
                    "chunk": json.dumps(
                        {
                            **event,
                            "part": {**event["part"], "id": "tool-two"},
                        }
                    ),
                }
            )
            log.write_text("".join(json.dumps(row) + "\n" for row in rows))
            log.chmod(0o600)
            result = inspect(log)
            self.assertEqual(result["state"], "verified")
            self.assertEqual(result["bash_tool_events"], 1)
            self.assertEqual(result["raw_bytes_observed"], 500)
            self.assertEqual(result["presented_bytes_observed"], 30)
            self.assertEqual(result["confirmed_eligible_commands"], 1)
            self.assertEqual(result["unqualified_by_raw_bytes"], [])
            self.assertEqual(result["provider_step_events"], 2)
            self.assertEqual(result["provider_steps_missing_usage"], 1)
            self.assertEqual(
                result["actual_provider_usage"],
                {
                    "observed_steps": 1,
                    "steps_missing_usage": 1,
                    "input": 50,
                    "output": 10,
                    "reasoning": 2,
                    "total": 60,
                    "cache_read": 8,
                    "cache_write": 0,
                },
            )
            self.assertEqual(
                result["retained_shell_shapes"],
                {
                    "standalone": 0,
                    "shell_syntax": 1,
                    "unavailable": 0,
                },
            )
            self.assertNotIn("private-", json.dumps(result))
            log.chmod(0o644)
            self.assertEqual(inspect(log)["state"], "unavailable")

    def test_antigravity_catalog_distinguishes_missing_and_unavailable(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_antigravity"]
        with tempfile.TemporaryDirectory() as directory:
            executable = Path(directory) / "agy"
            self.assertEqual(inspect(str(executable), "carbon")["state"], "unavailable")
            executable.write_text(
                '#!/bin/sh\ncase "$1" in\n'
                "--version) echo 1.5.20;;\n"
                "models) printf 'hydrogen\\tprivate display label\\nhydrogen\\tduplicate\\n"
                "invalid label\\tmetadata\\n\\tempty identifier\\n';;\nesac\n"
            )
            executable.chmod(0o700)
            self.assertEqual(
                inspect(str(executable), "carbon"),
                {
                    "state": "model-missing",
                    "requested_model": "carbon",
                    "version": "1.5.20",
                    "automatic_boundary": "unsupported",
                    "catalog_size": 1,
                },
            )
            listed = inspect(str(executable), "hydrogen")
            self.assertEqual(listed["state"], "listed")
            self.assertEqual(listed["catalog_size"], 1)
            self.assertEqual(listed["automatic_boundary"], "unsupported")
            version = subprocess.CompletedProcess([str(executable), "--version"], 0, "1.5.20\n")
            timeout = subprocess.TimeoutExpired([str(executable), "models"], 12)
            with patch("subprocess.run", side_effect=[version, timeout]):
                self.assertEqual(
                    inspect(str(executable), "carbon"),
                    {
                        "state": "unavailable",
                        "reason": "Antigravity catalog query failed",
                        "requested_model": "carbon",
                        "version": "1.5.20",
                        "automatic_boundary": "unsupported",
                    },
                )
            executable.write_text(executable.read_text().replace("1.5.20", "1.5.22"))
            newer = inspect(str(executable), "hydrogen")
            self.assertEqual(newer["version"], "1.5.22")
            self.assertEqual(newer["state"], "listed")
            self.assertEqual(newer["automatic_boundary"], "unsupported")
            executable.write_text(executable.read_text().replace("1.5.22", "1.6.0"))
            self.assertEqual(inspect(str(executable), "hydrogen")["automatic_boundary"], "unqualified")

    def test_antigravity_unrecognized_catalog_is_not_a_missing_model(self):
        inspect = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))["inspect_antigravity"]
        with tempfile.TemporaryDirectory() as directory:
            executable = Path(directory) / "agy"
            executable.write_text("#!/bin/sh\nexit 1\n")
            executable.chmod(0o700)
            for code, data in ((0, ""), (0, "label only"), (0, "carbon\t   "), (1, "private response")):
                with self.subTest(code=code, data=data):
                    version = subprocess.CompletedProcess([], 0, "1.5.22")
                    catalog = subprocess.CompletedProcess([], code, data)
                    with patch("subprocess.run", side_effect=[version, catalog]) as probe:
                        report = inspect(str(executable), "carbon")
                    self.assertEqual(report["state"], "unavailable")
                    self.assertNotIn("private response", json.dumps(report))
                    self.assertEqual([call.args[0][1:] for call in probe.call_args_list], [["--version"], ["models"]])


if __name__ == "__main__":
    unittest.main()
