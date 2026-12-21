import json
import os
import runpy
import shutil
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]


class HostSetup(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="host setup ")
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name).resolve()
        self.root = self.home / "ai/repos/agent-skills"
        for name in ("configure-host.py", "skill_links.py", "skills-doctor.py", "fleet.json"):
            source = ROOT / "control-plane" / name
            target = self.root / "control-plane" / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, target)
        (self.root / "machines").mkdir()
        (self.root / "bin").mkdir()
        for name in (
            "fleet-get-secret.py",
            "fleet-account-login.sh",
            "fleet-infisical-setup.py",
            "fleet-secret-import.py",
        ):
            (self.root / "bin" / name).touch(mode=0o755)
        self.gateway = self.home / ".openclaw/openclaw.json"
        self.backup = self.gateway.with_name("openclaw.pre-fleet.json")
        self.router = self.home / ".claw-router/config.json"
        self.code = self.home / ".config/opencode/opencode.json"
        self.identity = self.home / ".config/agent-fleet/machine.json"
        self.workspace = self.home / "ai/workspace/AGENTS.md"

    def put(self, path, text):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    def configure(self, success=True, seed=1):
        result = subprocess.run(
            [sys.executable, "-B", self.root / "control-plane/configure-host.py"],
            cwd=self.home,
            env={
                "HOME": str(self.home),
                "PATH": os.defpath,
                "FLEET_MACHINE_ID": "test-host",
                "PYTHONHASHSEED": str(seed),
            },
            capture_output=True,
            text=True,
            timeout=15,
            umask=0o022,
        )
        self.assertEqual(result.returncode == 0, success, result.stderr)
        self.assertNotIn("private-marker", result.stdout + result.stderr)
        return result

    def test_existing_owner_state_and_first_backup_survive_replay(self):
        self.put(self.workspace, "Owner workspace\n")
        self.put(self.router, '{"accounts":[{"name":"claude-1","enabled":true,"extra":"private-marker"}]}')
        self.put(self.code, '{"model":"custom/main","provider":{"deepseek":{"options":{"apiKey":"private-marker"}}}}')
        original = {
            "gateway": {"auth": {"mode": "token", "token": "private-marker"}},
            "agents": {"defaults": {"models": {"custom": {}}, "model": {"fallbacks": ["custom"]}}},
            "tools": {"sessions": {"visibility": "self"}, "agentToAgent": {"enabled": False}},
            "plugins": {"allow": ["a", "b"], "entries": {"fleet-cli": {"config": {"keep": True}}}},
        }
        self.put(self.gateway, json.dumps(original))
        self.configure()
        self.assertEqual(self.workspace.read_text(), "Owner workspace\n")
        current = json.loads(self.gateway.read_text())
        self.assertEqual(current["gateway"]["auth"], original["gateway"]["auth"])
        self.assertEqual(current["tools"], original["tools"])
        self.assertEqual(current["plugins"]["allow"], ["a", "b", "fleet-cli"])
        self.assertTrue(current["plugins"]["entries"]["fleet-cli"]["config"]["keep"])
        self.assertIn("custom", current["agents"]["defaults"]["models"])
        self.assertEqual(current["agents"]["defaults"]["model"]["fallbacks"], ["custom"])
        settings = json.loads(self.code.read_text())
        self.assertEqual(settings["model"], "custom/main")
        self.assertEqual(settings["provider"]["deepseek"]["options"]["apiKey"], "private-marker")
        accounts = json.loads(self.router.read_text())["accounts"]
        self.assertEqual(len(accounts), 3)
        self.assertTrue(accounts[0]["enabled"])
        paths = [self.router, self.gateway, self.code, self.identity, self.backup]
        before = [(p.read_bytes(), p.stat().st_mtime_ns) for p in paths]
        self.configure(seed=45)
        self.assertEqual(before, [(p.read_bytes(), p.stat().st_mtime_ns) for p in paths])
        self.assertEqual(self.backup.read_text(), json.dumps(original))
        for path in paths:
            self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600)

    def test_fresh_host_uses_separate_provider_credentials(self):
        self.configure()
        settings = json.loads(self.code.read_text())
        self.assertEqual(settings["model"], "litellm/deepseek-v4-pro")
        self.assertEqual(settings["small_model"], "litellm/hybrid-coder")
        for provider, key in (("litellm", "LITELLM_API_KEY"), ("deepseek", "DEEPSEEK_API_KEY")):
            self.assertEqual(settings["provider"][provider]["options"]["apiKey"], "{env:" + key + "}")
        self.assertEqual(json.loads(self.gateway.read_text())["gateway"]["bind"], "loopback")
        self.configure()
        self.assertFalse(self.backup.exists())

    def test_owner_jsonc_is_not_shadowed(self):
        path = self.code.with_suffix(".jsonc")
        self.put(path, "// Owner settings\n{}")
        self.configure()
        self.assertFalse(self.code.exists())
        self.assertEqual(path.read_text(), "// Owner settings\n{}")

    def test_invalid_late_config_stops_before_writes(self):
        self.put(self.router, '{"accounts":[]}')
        self.put(self.code, '{"private-marker":')
        self.configure(False)
        self.assertFalse(self.identity.exists())
        self.assertFalse(self.gateway.exists())
        self.assertEqual(self.router.read_text(), '{"accounts":[]}')

    def test_linked_config_and_backup_are_never_followed(self):
        target = self.home / "owner"
        self.put(target, "{}")
        self.put(self.gateway, "{}")
        for path in [self.code, self.gateway, self.backup]:
            with self.subTest(path=path):
                path.parent.mkdir(parents=True, exist_ok=True)
                path.unlink(missing_ok=True)
                path.symlink_to(target)
                self.configure(False)
                self.assertEqual(target.read_text(), "{}")
                self.assertFalse(self.identity.exists())
                path.unlink()
                self.put(self.gateway, "{}")

    def test_linked_settings_directory_is_rejected_before_changes(self):
        owner = self.home / "external"
        owner.mkdir()
        self.gateway.parent.symlink_to(owner)
        self.configure(False)
        self.assertEqual(list(owner.iterdir()), [])
        self.assertFalse(self.identity.exists())

    def test_unreadable_structure_and_duplicate_keys_are_not_rewritten(self):
        for text in ('{"plugins":{"allow":"private-marker"}}', '{"agents":{"list":{}}}', '{"key":1,"key":2}'):
            with self.subTest(text=text):
                self.put(self.gateway, text)
                self.configure(False)
                self.assertEqual(self.gateway.read_text(), text)
                self.assertFalse(self.identity.exists())

    def test_interrupted_private_replace_keeps_original_and_removes_staging(self):
        with patch.object(sys, "path", [str(self.root / "control-plane"), *sys.path]):
            publish = runpy.run_path(str(self.root / "control-plane/configure-host.py"))["publish"]
        self.put(self.gateway, "original")
        with patch.object(os, "replace", side_effect=OSError("interrupted")):
            with self.assertRaisesRegex(OSError, "interrupted"):
                publish(self.gateway, b"replacement", b"original")
        self.assertEqual(self.gateway.read_bytes(), b"original")
        self.assertEqual(list(self.gateway.parent.iterdir()), [self.gateway])

    def test_preserves_commands_and_units_and_merges_legacy_agent_settings(self):
        self.put(
            self.gateway,
            json.dumps(
                {
                    "agents": {
                        "entries": {"main": {"workspace": "owner"}},
                        "list": [{"id": "main", "workspace": "old", "name": "legacy", "default": True}],
                    }
                }
            ),
        )
        unit = self.home / ".config/systemd/user/agent-skills-sync.service"
        self.put(unit, "owner unit")
        self.put(self.root / "commands/task.md", "canonical")
        command = self.home / ".claude/commands/task.md"
        self.put(command, "local task")
        self.configure()
        self.assertEqual(unit.read_text(), "owner unit")
        self.assertEqual(command.read_text(), "local task")
        self.assertTrue((self.home / ".local/bin/fleet-account-login").is_symlink())
        self.assertTrue(unit.with_suffix(".timer").is_file())
        agents = json.loads(self.gateway.read_text())["agents"]
        self.assertNotIn("list", agents)
        self.assertEqual(agents["entries"]["main"], {"workspace": "owner", "name": "legacy"})


if __name__ == "__main__":
    unittest.main()
