"""Only exercise the profile synchronizer in disposable directories."""

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "sync_agents.py"


class ProfileSync(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="profile sync ")
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.source = self.home / "source"
        self.target = self.home / "target"
        self.source.mkdir()
        self.target.mkdir()

    def profile(self, root, header, body="", name="demo"):
        path = root / (name + ".md")
        path.write_bytes(f"---\nname: {name}\n{header}\n---\n{body}".encode())
        return path

    def sync(self, *args, ok=True):
        result = subprocess.run(
            [sys.executable, "-B", SCRIPT, "--source", self.source, "--target", self.target, *args],
            cwd=self.home,
            capture_output=True,
            timeout=10,
            env={"HOME": str(self.home), "PATH": os.defpath},
        )
        self.assertEqual(result.returncode == 0, ok, result.stderr)
        self.assertNotIn(b"private-marker", result.stdout + result.stderr)
        return result

    def test_scoped_and_idempotent(self):
        self.profile(self.source, "model: opus\nskills:\n  - one\n  - two\ninitialPrompt: |\n  private-marker\n  next")
        body = "model: keep\n---\ninitialPrompt: example\n"
        dest = self.profile(self.target, "skills:\n  - old\n  - extra\n# keep\ncolor: red", body)
        before = dest.read_bytes().replace(b"\n", b"\r\n")
        dest.write_bytes(before)
        dest.chmod(0o640)
        self.assertIn(b"model", self.sync().stdout)
        self.assertEqual(dest.read_bytes(), before)
        self.sync("--apply")
        after = dest.read_bytes()
        self.assertEqual(after.split(b"\r\n---\r\n", 1)[1], body.replace("\n", "\r\n").encode())
        self.assertIn(b"# keep\r\ncolor: red", after)
        fields = yaml.safe_load(after.split(b"\r\n---\r\n", 1)[0])
        self.assertEqual(fields["skills"], ["one", "two"])
        self.assertEqual(fields["model"], "opus")
        self.assertEqual(fields["initialPrompt"], "private-marker\nnext\n")
        self.assertEqual(dest.stat().st_mode & 0o777, 0o640)
        info = dest.stat()
        self.sync("--apply")
        self.assertEqual(dest.stat().st_ino, info.st_ino)

    def test_bad_profile_aborts_entire_plan(self):
        self.profile(self.source, "model: opus")
        first = self.profile(self.target, "model: sonnet")
        before = first.read_bytes()
        self.profile(self.target, "model: sonnet", name="zzz")
        for bad in [
            "model: x\nmodel: y",
            "skills: [unclosed",
            "permissionMode: bypassPermissions",
            "maxTurns: true",
            "model: &a sonnet\nother: *a",
            "skills: not-a-list",
        ]:
            with self.subTest(bad=bad):
                self.profile(self.source, bad, name="zzz")
                self.sync("--apply", ok=False)
                self.assertEqual(first.read_bytes(), before)

    def test_broken_and_external_links_are_not_followed(self):
        original = self.profile(self.target, "model: sonnet")
        source = self.source / "demo.md"
        source.symlink_to(self.home / "outside.md")
        self.sync("--apply", ok=False)
        outside = self.profile(self.home, "model: opus", name="outside")
        self.sync("--apply", ok=False)
        self.assertIn("sonnet", original.read_text())
        source.unlink()
        self.profile(self.source, "model: opus")
        original.unlink()
        original.symlink_to(outside)
        self.sync("--apply", ok=False)
        self.assertTrue(original.is_symlink())

    def test_multiline_unicode_and_sibling_alias(self):
        self.profile(self.source, 'initialPrompt: "🌿 \\\\1"\nbackground: true\nmaxTurns: 12')
        path = self.profile(self.target, "initialPrompt: |\n  old\n  text\n# saved\nbackground: false # kept")
        alias = self.target / "alias.md"
        alias.symlink_to("demo.md")
        self.sync("--apply")
        self.assertTrue(alias.is_symlink())
        (self.source / "alias.md").symlink_to("missing.md")
        self.sync("--apply", ok=False)
        text = path.read_text()
        self.assertIn("# saved\nbackground: true # kept", text)
        self.assertEqual(yaml.safe_load(text.split("---")[1])["initialPrompt"], "🌿 \\1")

    def test_cannot_remove_existing_denials(self):
        self.profile(self.source, "disallowedTools: [Write]")
        dest = self.profile(self.target, "disallowedTools: Write, Edit")
        self.sync("--apply", ok=False)
        self.assertIn("Write, Edit", dest.read_text())

    def test_bom_and_empty_field(self):
        self.profile(self.source, 'model: "on"')
        dest = self.profile(self.target, "model:")
        dest.write_bytes(b"\xef\xbb\xbf" + dest.read_bytes())
        self.sync("--apply")
        self.assertTrue(dest.read_bytes().startswith(b"\xef\xbb\xbf---"))
        self.assertIn('model: "on"', dest.read_text())


if __name__ == "__main__":
    unittest.main()
