"""Exercise the audit against private temporary catalog copies."""

import os
import runpy
import stat
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import yaml

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "bin/frontmatter-audit.py"


def metadata(path):
    return yaml.safe_load(path.read_text(encoding="utf-8").split("---", 2)[1])


class FrontmatterAudit(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name)
        self.root = self.home / ".claude/plugins/heymegabyte-agent-skills"
        (self.root / "rules").mkdir(parents=True)

    def put(self, name, content):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content.encode())
        return path

    def audit(self, *args, status=0):
        result = subprocess.run(
            [sys.executable, "-B", SCRIPT, *args],
            text=True,
            capture_output=True,
            timeout=15,
            env={
                **os.environ,
                "HOME": str(self.home),
                "AGENT_SKILLS_ROOT": str(self.root),
                # The temporary home hides user-installed dependencies.
                "PYTHONPATH": str(Path(yaml.__file__).resolve().parents[1]),
            },
        )
        self.assertEqual(result.returncode, status, result)
        return result

    def test_preview_check_apply_and_idempotence(self):
        path = self.put("rules/local.md", "# Local\n")
        self.assertIn("rules/local.md", self.audit().stdout)
        self.audit("--check", status=1)
        self.assertEqual(path.read_bytes(), b"# Local\n")
        self.audit("--apply")
        first = path.read_bytes()
        self.assertNotIn("paths", metadata(path))
        self.audit("--check")
        self.audit("--apply")
        self.assertEqual(path.read_bytes(), first)

    def test_preserve_authored_fields_comments_and_crlf(self):
        text = (
            '---\r\nname: app-foundation\r\ndescription: Local\r\n"priority": 4 # custom\r\n'
            'triggers:\r\n- "keep"\r\npack: local\r\nmetadata:\r\n  paths: nested\r\n---\r\n# Local\r\n'
        )
        path = self.put("21-app-foundation/SKILL.md", text)
        path.chmod(0o640)
        self.audit("--apply")
        self.assertEqual(path.read_bytes(), text.encode())
        self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o640)

    def test_omitted_scope_is_already_complete(self):
        paths = [
            self.put("rules/plain.md", "---\npriority: 3\ntriggers: []\n---\nPlain"),
            self.put("custom/SKILL.md", "---\nname: custom\ndescription: Custom\npriority: 3\ntriggers: []\n---\nBody"),
        ]
        before = [path.read_bytes() for path in paths]
        self.audit("--check")
        self.audit("--apply")
        self.assertEqual(before, [path.read_bytes() for path in paths])

    def test_authored_paths_override_matching_source(self):
        for value in ("[]", '["stack:custom"]'):
            with self.subTest(value=value):
                path = self.put("rules/frontend-stack.md", f"---\npaths: {value}\n---\nLocal")
                self.audit("--apply")
                self.assertEqual(metadata(path)["paths"], yaml.safe_load(value))
                self.audit("--check")

    def test_matching_source_defaults_respect_current_catalog(self):
        path = self.put("rules/frontend-stack.md", "---\nname: frontend-stack\n---")
        self.audit("--apply")
        source = metadata(ROOT / "rules/frontend-stack.md")
        self.assertNotIn("pack", metadata(path))
        for key in ("priority", "paths", "triggers"):
            self.assertEqual(metadata(path)[key], source[key])
        self.assertFalse(path.read_bytes().endswith(b"\n"))

    def test_invalid_later_input_aborts_batch(self):
        earlier = self.put("rules/aaa.md", "Earlier")
        for header in (
            "---\nname: missing",
            "---\npack: a\npack: b\n---",
            "---\npaths: [false]\n---",
            "---\ntriggers: [\n---",
            "\ufeff---\npack: misc\n---",
        ):
            with self.subTest(header=header):
                later = self.put("rules/zzz.md", header)
                result = self.audit("--apply", status=2)
                self.assertIn("zzz.md", result.stderr)
                self.assertNotIn("Traceback", result.stderr)
                self.assertEqual(earlier.read_bytes(), b"Earlier")
                self.assertEqual(later.read_bytes(), header.encode())

    def test_invalid_skill_does_not_acquire_fabricated_metadata(self):
        path = self.put("42-unknown/SKILL.md", "# Missing description")
        self.audit("--apply", status=2)
        self.assertEqual(path.read_text(), "# Missing description")

    def test_invalid_root_and_abbreviated_write_flag_are_rejected(self):
        target = self.put("rules/local.md", "# Local")
        self.audit("--root", self.home / "absent", status=2)
        self.audit("--app", status=2)
        self.assertEqual(target.read_text(), "# Local")

    def test_linked_target_cannot_redirect_writes(self):
        target = self.home / "outside.md"
        target.write_bytes(b"Outside")
        (self.root / "rules/local.md").symlink_to(target)
        self.audit("--apply", status=2)
        self.assertEqual(target.read_bytes(), b"Outside")

    def test_concurrent_edit_stops_replacement_and_cleans_up(self):
        apply_change = runpy.run_path(str(SCRIPT))["apply_change"]
        path = self.put("rules/changed.md", "Concurrent edit")
        with self.assertRaisesRegex(ValueError, "changed during"):
            apply_change(path, b"Original", b"Proposed")
        self.assertEqual(path.read_bytes(), b"Concurrent edit")
        self.assertEqual(list(path.parent.iterdir()), [path])

    def test_unusual_rule_names_and_body_delimiters_round_trip(self):
        path = self.put('rules/new"🌱.md', "Title\n---\nbody\n")
        self.audit("--apply")
        self.assertEqual(metadata(path)["name"], path.stem)
        self.assertTrue(path.read_bytes().endswith(b"Title\n---\nbody\n"))

    def test_explicit_root_preserves_non_targets_and_complete_documents(self):
        default = self.put("rules/default.md", "Default")
        alt = self.home / "other"
        (alt / "rules/nested").mkdir(parents=True)
        complete = alt / "rules/complete.md"
        complete.write_bytes(b"---\npack: keep\npriority: high\ntriggers: []\npaths: []\n---\nKeep")
        unchanged = [default, complete]
        for relative in ("README.md", "rules/nested/memo.md", "rules/memo.txt"):
            other = alt / relative
            other.write_text("Untouched")
            unchanged.append(other)
        before = {path: (path.read_bytes(), path.stat().st_ino) for path in unchanged}
        pending = alt / "rules/target.md"
        pending.write_text("Target")
        self.audit("--root", alt, "--apply")
        self.assertNotIn("paths", metadata(pending))
        self.assertEqual(before, {path: (path.read_bytes(), path.stat().st_ino) for path in unchanged})

    def test_claim_only_one_target_pack_and_preserve_existing_claim(self):
        for name, members in {
            "custom": ["frontend-stack", "two", "authored"],
            "other": ["two", "authored"],
        }.items():
            entries = "".join(f"  - rules/{slug}\n" for slug in members)
            self.put(f"_packs/{name}.yml", f"name: {name}\ndescription: Example\nmembers:\n{entries}")
        local = self.put("rules/frontend-stack.md", "# Local")
        overlap = self.put("rules/two.md", "# Overlap")
        authored = self.put("rules/authored.md", "---\npack: other\n---\n# Owner choice")
        pack_only = self.put("rules/no-owner.md", "---\npriority: 3\ntriggers: []\npaths: []\n---")
        self.audit("--apply")
        self.assertEqual(metadata(local)["pack"], "custom")
        self.assertEqual(metadata(authored)["pack"], "other")
        for path in [overlap, pack_only]:
            self.assertNotIn("pack", metadata(path))
        self.audit("--check")

    def test_invalid_pack_manifest_stops_planning(self):
        original = self.put("rules/target.md", "Unchanged")
        self.put("_packs/core.yml", "name: wrong\n")
        self.audit("--apply", status=2)
        self.assertEqual(original.read_bytes(), b"Unchanged")


if __name__ == "__main__":
    unittest.main()
