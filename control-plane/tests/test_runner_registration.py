"""Model GitHub and systemd in memory. No remote or host operations."""

import hashlib
import importlib.util
import io
import json
import os
import subprocess
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

BASE = Path(__file__).resolve().parents[1]
with patch.object(sys, "path", [str(BASE), *sys.path]):
    fleet = importlib.import_module("fleet")
    importlib.import_module("runner_safety")
    archive_tools = importlib.import_module("runner_archive")


def config():
    return {
        "machine": "ubuntu-proxmox-primary",
        "runnerInstances": 1,
        "runnerLabels": ["self-hosted", "linux", "ubuntu", "proxmox-vm", "agent"],
        "projects": [
            {"repository": "heymegabyte/fixture", "enabled": True},
            {"repository": "heymegabyte/disabled", "enabled": False},
        ],
    }


def load(home, script="register-runners.py"):
    spec = importlib.util.spec_from_file_location("registration", BASE / script)
    module = importlib.util.module_from_spec(spec)
    with patch.multiple(
        fleet,
        HOME=home,
        AI=home / "ai",
        manifest=config,
        gh=Mock(side_effect=AssertionError("GitHub called during import")),
        command=Mock(side_effect=AssertionError("host mutation during import")),
    ):
        spec.loader.exec_module(module)
    return module


class RunnerTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name).resolve()
        self.runner = load(self.home)
        self.enterContext(patch.dict(os.environ, {"HOME": temp.name, "UNRELATED_SECRET": "secret-marker"}, clear=True))
        self.enterContext(patch.object(archive_tools.platform, "system", return_value="Linux"))
        self.enterContext(patch.object(archive_tools.platform, "machine", return_value="x86_64"))

    def test_default_is_offline_and_overrides_precede_label_selection(self):
        os.environ["FLEET_MACHINE_ID"] = "other"
        plan = self.runner.run(False)
        self.assertFalse(plan["applied"])
        self.assertEqual(plan["labels"], ["agent"])
        self.assertEqual(plan["repositories"], ["heymegabyte/fixture"])
        self.assertFalse((self.home / "ai").exists())

    def test_invalid_names_and_unsafe_labels_cannot_reach_github(self):
        for field, value in (
            ("FLEET_MACHINE_ID", "a\nInjected=true"),
            ("FLEET_RUNNER_LABELS", "valid,%h"),
            ("FLEET_RUNNER_LABELS", "valid,,bad"),
        ):
            with patch.dict(os.environ, {field: value}), self.assertRaises(ValueError):
                self.runner.run(True)

    def test_pagination_rejects_duplicate_or_incomplete_pages(self):
        for second in ([], [{"id": 1}]):
            self.runner.gh = Mock(
                side_effect=[{"total_count": 2, "runners": [{"id": 1}]}, {"total_count": 2, "runners": second}]
            )
            with self.assertRaises(ValueError):
                self.runner.pages("route", "runners")
        self.runner.gh = Mock(
            side_effect=[{"total_count": 2, "runners": [{"id": 1}]}, {"total_count": 2, "runners": [{"id": 2}]}]
        )
        self.assertEqual([r["id"] for r in self.runner.pages("route", "runners")], [1, 2])

    def test_registration_uses_minimal_environment_and_never_relays_diagnostics(self):
        self.runner.gh = Mock(return_value={"token": "private-token"})

        def child(args, **kwargs):
            self.assertNotIn("private-token", repr(args))
            self.assertNotIn("UNRELATED_SECRET", kwargs["env"])
            self.assertEqual(kwargs["env"]["ACTIONS_RUNNER_INPUT_TOKEN"], "private-token")
            self.assertEqual(kwargs["stderr"], subprocess.DEVNULL)
            raise subprocess.TimeoutExpired(args, 180, stderr="private-marker")

        with patch.object(subprocess, "run", side_effect=child), self.assertRaises(RuntimeError) as error:
            self.runner.configure(self.home, "unit-01", ["agent"])
        self.assertNotIn("private", str(error.exception))
        self.assertNotIn("ACTIONS_RUNNER_INPUT_TOKEN", os.environ)

    def make_archive(self, bad=False):
        stream = io.BytesIO()
        with tarfile.open(fileobj=stream, mode="w:gz") as archive:
            for name in ["run.sh", "config.sh", "../outside" if bad else "bin/Runner.Listener"]:
                item = tarfile.TarInfo(name)
                item.mode = 0o755
                archive.addfile(item)
        data = stream.getvalue()
        name = "actions-runner-linux-x64-2.333.0.tar.gz"
        path = self.home / "ai/tools" / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        self.release = {
            "tag_name": "v2.333.0",
            "assets": [
                {
                    "name": name,
                    "size": len(data),
                    "digest": "sha256:" + hashlib.sha256(data).hexdigest(),
                    "browser_download_url": "https://github.com/actions/runner/releases/download/v2.333.0/" + name,
                }
            ],
        }
        return path

    def test_bad_cache_or_unsafe_archive_precedes_remote_mutation(self):
        for bad in (False, True):
            path = self.make_archive(bad)
            if not bad:
                path.write_bytes(b"partial")
            self.runner.gh = Mock(return_value=self.release)
            with self.assertRaises((RuntimeError, ValueError, tarfile.TarError)):
                self.runner.run(True)
            self.assertTrue(all(len(c.args) == 1 for c in self.runner.gh.call_args_list))
            self.assertFalse((self.home / "ai/runners/worker-01/config.sh").exists())

    def test_unregistered_existing_scripts_are_never_executed(self):
        directory = self.home / "ai/runners/worker-01"
        directory.mkdir(parents=True)
        (directory / "run.sh").write_text("partial")
        with self.assertRaises(ValueError):
            self.runner.run(True)

    def test_setup_registration_requires_explicit_opt_in(self):
        with patch.object(subprocess, "run", side_effect=AssertionError("setup ran on import")):
            setup = load(self.home, "finish-setup.py")
        setup.command = Mock()
        setup.configure_runners(False)
        setup.command.assert_not_called()
        setup.configure_runners(True)
        self.assertEqual(setup.command.call_count, 1)
        self.assertEqual(setup.command.call_args_list[0].args[0][-1], "--apply")

    def test_malformed_enabled_flag_fails_before_repository_changes(self):
        data = config()
        data["projects"][1]["enabled"] = "false"
        self.runner.manifest = lambda: data
        with self.assertRaises(ValueError):
            self.runner.run(True)

    def simulate(self):
        self.make_archive()
        name = "ubuntu-proxmox-primary-01"
        group = {
            "id": 7,
            "name": self.runner.GROUP,
            "default": False,
            "inherited": False,
            "visibility": "selected",
            "allows_public_repositories": False,
        }
        self.worker = {
            "id": 9,
            "name": name,
            "status": "online",
            "labels": [{"name": v} for v in ("agent", "ubuntu", "proxmox-vm", "self-hosted", "Linux", "X64")],
        }
        self.repo = {
            "id": 5,
            "full_name": "heymegabyte/fixture",
            "archived": False,
            "disabled": False,
            "visibility": "private",
        }
        base = self.runner.GROUPS
        query = "?per_page=100&page=1"
        self.selected = {"total_count": 1, "repositories": [{"id": 5}]}
        routes = {
            "repos/actions/runner/releases/latest": self.release,
            "repos/heymegabyte/fixture": self.repo,
            base + query: {"total_count": 1, "runner_groups": [group]},
            base + "/7": group,
            base + "/7/repositories" + query: self.selected,
            base + "/7/runners" + query: {"total_count": 1, "runners": [self.worker]},
        }

        def request(path, method="GET", body=None):
            if method == "PUT" and path == base + "/7/repositories":
                self.assertEqual(body, {"selected_repository_ids": [5]})
                return
            if method == "PATCH" and path == base + "/7":
                self.assertTrue(body["allows_public_repositories"])
                group.update(body)
                return
            self.assertEqual(method, "GET")
            return routes[path]

        self.runner.gh = Mock(side_effect=request)
        self.runner.command = Mock(return_value="active")

        def configure(path, actual, labels):
            self.assertEqual(actual, name)
            (path / ".runner").write_text(
                json.dumps(
                    {
                        "agentId": 9,
                        "agentName": actual,
                        "poolId": 7,
                        "poolName": group["name"],
                        "gitHubUrl": "https://github.com/heymegabyte",
                    }
                )
            )
            (path / ".credentials").write_text("{}")

        self.runner.configure = Mock(side_effect=configure)
        self.enterContext(patch.object(self.runner.time, "sleep"))

    def prepare(self):
        def metadata(url, **kwargs):
            self.assertEqual(url, "https://api.github.com/repos/actions/runner/releases/latest")
            response = io.BytesIO(json.dumps(self.release).encode())
            response.geturl = lambda: url
            return response

        with (
            patch("urllib.request.urlopen", side_effect=metadata),
            patch("subprocess.run", return_value=Mock(stdout=self.version)) as probe,
        ):
            module = load(self.home, "prepare-runners.py")
            if hasattr(module, "main"):
                module.main()
            return probe

    def test_download_publishes_only_verified_bytes(self):
        path = self.make_archive()
        payload = path.read_bytes()
        path.unlink()
        url = "https://release-assets.githubusercontent.com/example"
        for body, location in [(payload[:-1], url), (payload + b"x", url), (payload, "https://example.org")]:
            response = io.BytesIO(body)
            response.geturl = Mock(return_value=location)
            with patch("urllib.request.urlopen", return_value=response), self.assertRaises(ValueError):
                archive_tools.download(self.runner.AI, self.release, "x64")
            self.assertFalse(path.exists())
        response = io.BytesIO(payload)
        response.geturl = Mock(return_value=url)
        with patch("urllib.request.urlopen", return_value=response):
            archive_tools.download(self.runner.AI, self.release, "x64")
        self.assertEqual(path.read_bytes(), payload)

    def test_archive_links_and_duplicate_members(self):
        for name, link in [("run.sh", None), ("node/npm", "../../escape"), ("node/npm", "../run.sh")]:
            stream = io.BytesIO()
            with tarfile.open(fileobj=stream, mode="w:gz") as archive:
                for executable in ("run.sh", "config.sh", "bin/Runner.Listener"):
                    entry = tarfile.TarInfo(executable)
                    entry.mode = 0o755
                    archive.addfile(entry)
                item = tarfile.TarInfo(name)
                if link:
                    item.type = tarfile.SYMTYPE
                    item.linkname = link
                archive.addfile(item)
            with tempfile.TemporaryDirectory(dir=self.home) as temp:
                folder = Path(temp) / "release"
                if link == "../run.sh":
                    archive_tools.extract(io.BytesIO(stream.getvalue()), folder)
                    self.assertEqual((folder / name).resolve(), folder / "run.sh")
                else:
                    with self.assertRaises((ValueError, tarfile.TarError)):
                        archive_tools.extract(io.BytesIO(stream.getvalue()), folder)

    def test_lock_and_worker_links(self):
        self.simulate()
        self.version = "2.333.0"
        with archive_tools.installation(self.runner.AI) as root:
            with self.assertRaises(BlockingIOError):
                self.prepare()
        worker = root / "worker-01"
        worker.symlink_to(self.home, target_is_directory=True)
        with self.assertRaises(ValueError):
            self.prepare()
        self.assertTrue(worker.is_symlink())

    def test_preparation_handoff(self):
        self.simulate()
        self.version = "2.333.0\n"
        self.prepare()
        worker = self.home / "ai/runners/worker-01"
        probe = self.prepare()
        self.assertNotEqual(Path(probe.call_args.kwargs["cwd"]), worker)
        self.assertNotIn("UNRELATED_SECRET", probe.call_args.kwargs["env"])
        self.runner.gh.assert_not_called()
        self.assertEqual(self.runner.run(True)["online"], 1)
        self.runner.configure.assert_called_once()
        with self.assertRaises(ValueError):
            self.prepare()
        self.assertTrue((worker / ".credentials").exists())

    def test_version_mismatch_revokes_success(self):
        self.simulate()
        self.version = "2.333.0"
        self.prepare()
        report = self.home / "ai/state/runner-preparation.json"
        self.assertEqual(json.loads(report.read_text())["version"], self.release["tag_name"])
        self.version = "2.332.0"
        with self.assertRaises(ValueError):
            self.prepare()
        self.assertEqual(json.loads(report.read_text()), {"status": "failed"})

    def test_drift_blocks_preparation_and_access(self):
        self.simulate()
        self.version = "2.333.0"
        self.prepare()
        worker = self.home / "ai/runners/worker-01"
        for file in [worker / "bin/Runner.Listener", worker / ".env"]:
            file.write_text("changed")
            with self.assertRaises(ValueError):
                self.prepare()
            with self.assertRaises(ValueError):
                self.runner.run(True)
            self.assertEqual(file.read_text(), "changed")
            file.unlink()
            if file.name == "Runner.Listener":
                file.touch(mode=0o755)
        self.runner.configure.assert_not_called()
        self.assertTrue(all(len(c.args) == 1 for c in self.runner.gh.call_args_list))

    def test_unsafe_metadata_never_publishes(self):
        self.simulate()
        self.version = "2.333.0"
        asset = self.release["assets"][0]
        for key, value in [("digest", None), ("size", True), ("browser_download_url", "https://example.org")]:
            with patch.dict(asset, {key: value}), self.assertRaises(ValueError):
                self.prepare()
        with patch.dict(self.release, {"assets": [asset, asset]}), self.assertRaises(ValueError):
            self.prepare()
        self.assertFalse((self.home / "ai/runners/worker-01").exists())

    def test_reuse_and_online_confirmation(self):
        self.simulate()
        self.repo["visibility"] = "public"
        for _ in range(2):
            self.assertEqual(self.runner.run(True)["online"], 1)
        self.runner.configure.assert_called_once()
        unit = self.home / ".config/systemd/user/agent-runner-01.service"
        self.assertIn("UMask=0077", unit.read_text())
        self.assertEqual(self.runner.command.call_args.args[0], ["systemctl", "--user", "is-active", unit.name])
        for key, value in (
            ("status", "offline"),
            ("name", "other"),
            ("id", 11),
            ("labels", self.worker["labels"][:-1]),
        ):
            with (
                patch.dict(self.worker, {key: value}),
                self.assertRaises(ValueError if key in ("name", "id") else RuntimeError),
            ):
                self.runner.run(True)
        self.runner.configure.assert_called_once()

    def test_stale_access_blocks_installation(self):
        self.simulate()
        self.selected["repositories"][0]["id"] = 6
        with self.assertRaisesRegex(ValueError, "policy"):
            self.runner.run(True)
        self.runner.configure.assert_not_called()
        self.runner.command.assert_not_called()

    def test_wrong_local_group_prevents_policy_edit(self):
        self.simulate()
        self.runner.run(True)
        file = self.home / "ai/runners/worker-01/.runner"
        file.write_text(json.dumps({**json.loads(file.read_text()), "poolId": 8}))
        self.runner.gh.reset_mock()
        self.selected["repositories"][0]["id"] = 6
        with self.assertRaises(ValueError):
            self.runner.run(True)
        self.assertTrue(all(len(c.args) == 1 for c in self.runner.gh.call_args_list))

    def test_cache_change_cannot_reach_extraction(self):
        cache = self.make_archive()
        digest = self.release["assets"][0]["digest"]
        cache.write_bytes(cache.read_bytes() + b"changed")
        with self.assertRaisesRegex(ValueError, "archive changed"):
            archive_tools.unpack(cache, self.home / "extracted", digest)
        self.assertFalse((self.home / "extracted").exists())

    def test_abbreviated_mutating_flags_are_rejected(self):
        for script, flag in (
            ("finish-setup.py", "--register"),
            ("register-runners.py", "--app"),
            ("runner_safety.py", "--rep"),
        ):
            result = subprocess.run(
                [sys.executable, str(BASE / script), flag, "--invalid"], capture_output=True, text=True, timeout=10
            )
            self.assertEqual(result.returncode, 2)
            self.assertIn("unrecognized arguments: " + flag, result.stderr)
