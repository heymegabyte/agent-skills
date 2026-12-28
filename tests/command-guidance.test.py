"""Offline command checks using a disposable repository."""

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
COMMANDS = """dashboard-cockpit
multimedia-enrich
saas
customer-changelog-check
prepare-skeleton-brief
vendor-rotation-calendar
prepare-multi-file-brief
ultimate-paperclip-goal
retro
cloudflare-bootstrap
skip-questions
agent-diversity-review
create-specialist-agent
drift-check
final-review
plan-execute-verify-repair
process
review-global-prompts
self-improve
update-agentskills""".split()


class CommandTests(unittest.TestCase):
    def test_manual_commands(self):
        for name in COMMANDS:
            with self.subTest(name=name):
                source = (ROOT / "commands" / (name + ".md")).read_text()
                header = yaml.safe_load(source.split("---", 2)[1])
                self.assertIs(header.get("disable-model-invocation"), True)
                self.assertIsInstance(header.get("argument-hint", ""), str)
                self.assertNotIn("allowed-tools", header)
                self.assertNotIn("model", header)

    def test_boundaries(self):
        for name, required, forbidden in [
            ("update-agentskills", "git ls-remote", "add -A"),
            ("skip-questions", "approval", "Disable the 5-clarifying"),
            ("vendor-rotation-calendar", "UID", "today + 90"),
            ("dashboard-cockpit", "@theme.tools/ui", "Spartan"),
            ("saas", "Amazon SES", "shadcn"),
            ("customer-changelog-check", "untracked", "CLAUDE_CHANGELOG_AUTOFIX"),
            ("retro", "bin/arc-retro.py", "git diff --shortstat"),
        ]:
            text = (ROOT / "commands" / (name + ".md")).read_text()
            with self.subTest(name=name):
                self.assertIn(required, text)
                self.assertNotIn(forbidden, text)

    def test_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
            env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull)

            def git(*args, **overrides):
                subprocess.run(
                    ["git", "-c", "user.name=Test", "-c", "user.email=test@example.org", *args],
                    cwd=root,
                    env={**env, **overrides},
                    check=True,
                    capture_output=True,
                )

            def retro(*args, success=True):
                result = subprocess.run(
                    [sys.executable, ROOT / "bin/arc-retro.py", *args],
                    cwd=root,
                    env=env,
                    capture_output=True,
                    text=True,
                )
                self.assertEqual(result.returncode == 0, success, result.stderr)

            git("init", "-q")
            (root / "rules").mkdir()
            edited = root / "rules/changed.md"
            edited.write_text("prior\n")
            removed = root / "delete"
            removed.write_text("gone\n")
            git("add", ".")
            old = "2001-01-01T00:00:00Z"
            git("commit", "-m", "old", GIT_AUTHOR_DATE=old, GIT_COMMITTER_DATE=old)
            retro("--out", "empty.md")
            self.assertIn("0 commits", (root / "empty.md").read_text())
            removed.unlink()
            edited.write_text("now\n")
            (root / "rules/new\npath").write_text("ok\n")
            (root / "15-site-generation").mkdir()
            (root / "15-site-generation/image").write_bytes(b"\0a")
            git("add", "-u")
            git("add", "rules", "15-site-generation")
            git("commit", "-m", "new")
            edited.write_text("uncommitted\n" * 10)
            retro("--since", "14", "--out", "report.md")
            report = (root / "report.md").read_text()
            for value in [
                "1 commit",
                "4 files",
                "+2 / -2",
                "15-site-generation",
                "1 binary",
                r"rules/new\npath",
                "delete",
                "rules/changed.md",
            ]:
                self.assertIn(value, report)
            self.assertNotIn("rules/changed.md", report.split("## Files Created")[1].split("##")[0])
            retro("--out", "report.md", success=False)
            self.assertEqual(report, (root / "report.md").read_text())
            retro("--since", "0", success=False)
            rev = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, env=env).strip().decode()
            git("update-index", "--add", "--cacheinfo", "160000," + rev + ",vendor")
            git("commit", "-m", "submodule")
            retro("--out", "module.md")
            self.assertIn("1 submodule", (root / "module.md").read_text())
            self.assertIn("+2 / -2", (root / "module.md").read_text())
            retro()
            self.assertEqual(len(list(root.glob("retrospectives/*.md"))), 1)


if __name__ == "__main__":
    unittest.main()
