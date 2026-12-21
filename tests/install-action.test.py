"""Run the declared composite step locally without enabling GitHub Actions."""

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
ACTION = yaml.safe_load((ROOT / "action.yml").read_text())
(STEP,) = ACTION["runs"]["steps"]
CONFIGS = {"codex": "AGENTS.md", "cursor": ".cursorrules", "copilot": ".github/copilot-instructions.md"}


class InstallAction(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(prefix="action consumer ")
        self.addCleanup(folder.cleanup)
        self.workspace = Path(folder.name)

    def install(self, success=True, **values):
        inputs = {key: values.get(key, row["default"]) for key, row in ACTION["inputs"].items()}
        expressions = {"${{ inputs." + key + " }}": value for key, value in inputs.items()}
        env = dict(os.environ, GITHUB_ACTION_PATH=str(ROOT), GITHUB_WORKSPACE=str(self.workspace))
        env.update({key: expressions[expression] for key, expression in STEP.get("env", {}).items()})
        self.assertEqual(STEP["shell"], "bash")
        self.assertNotIn("${{", STEP["run"])
        result = subprocess.run(
            ["bash", "-eo", "pipefail", "-c", STEP["run"]],
            cwd=self.workspace,
            env=env,
            capture_output=True,
            text=True,
            timeout=30,
        )
        self.assertEqual(result.returncode == 0, success, result.stderr)
        return result.stdout

    def test_complete_catalog(self):
        output = self.install()
        target = self.workspace / ".agentskills"
        manifest = json.loads((target / ".claude-plugin/plugin.json").read_text())
        self.assertEqual(manifest, json.loads((ROOT / ".claude-plugin/plugin.json").read_text()))
        self.assertIn(str(len(manifest["skills"])) + " root skills", output)
        for skill in manifest["skills"]:
            self.assertEqual((target / skill / "SKILL.md").read_bytes(), (ROOT / skill / "SKILL.md").read_bytes())
        for path in CONFIGS.values():
            self.assertEqual((self.workspace / path).read_bytes(), (ROOT / path).read_bytes())
        for style in manifest["outputStyles"]:
            self.assertTrue((target / style).is_file())

        def catalog(root):
            return subprocess.check_output(
                [
                    "python3",
                    "-B",
                    "-c",
                    'import runpy; print(sorted(row["id"] for row in runpy.run_path("bin/skill-router.py")["discover_skills"]()))',
                ],
                cwd=root,
                env=dict(os.environ, AGENT_SKILLS_ROOT=str(root)),
                text=True,
                timeout=30,
            )

        self.assertEqual(catalog(target), catalog(ROOT))

    def test_existing_instructions_and_repeat(self):
        target = "local copies/skills 'quoted' $HOME"
        instructions = self.workspace / "AGENTS.md"
        instructions.write_text("owned by project")
        for _ in range(2):
            self.install(tool="codex", target=target)
        self.assertEqual(instructions.read_text(), "owned by project")
        self.assertTrue((self.workspace / target / "28-cf-integrations-reference/SKILL.md").is_file())
        for other in (".cursorrules", ".github", target + "/.claude-plugin"):
            self.assertFalse((self.workspace / other).exists())

    def test_invalid_inputs_and_links(self):
        with tempfile.TemporaryDirectory() as outside:
            (self.workspace / "link").symlink_to(outside, target_is_directory=True)
            (self.workspace / ".github").symlink_to(outside, target_is_directory=True)
            for target in ("", ".", "../escape", outside, "link/site", ".git/config", "bad\nname"):
                with self.subTest(target=target):
                    self.install(False, target=target, tool="claude")
            self.install(False, tool="unknown")
            self.install(False, tool="copilot")
            self.assertFalse((self.workspace / ".agentskills").exists())
            self.assertEqual(list(Path(outside).iterdir()), [])

    def test_instruction_parent_is_a_file(self):
        (self.workspace / ".github").write_text("local")
        self.install(False, tool="copilot")
        self.assertFalse((self.workspace / ".agentskills").exists())
        self.assertEqual((self.workspace / ".github").read_text(), "local")

    def test_tool_selection(self):
        for tool in ("cursor", "copilot", "claude"):
            with self.subTest(tool=tool):
                self.install(tool=tool, target=tool)
                self.assertEqual((self.workspace / tool / ".claude-plugin").exists(), tool == "claude")
                for key, name in CONFIGS.items():
                    location = self.workspace / name
                    self.assertEqual(location.exists(), key == tool)
                    if location.exists():
                        location.unlink()

    def test_occupied_target(self):
        target = self.workspace / ".agentskills"
        target.mkdir()
        (target / "notes").write_text("local")
        self.install(False)
        self.assertEqual([p.name for p in target.iterdir()], ["notes"])
        self.assertFalse((self.workspace / "AGENTS.md").exists())


if __name__ == "__main__":
    unittest.main()
