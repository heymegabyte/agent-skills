import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location("skills_doctor", Path(__file__).resolve().parents[1] / "skills-doctor.py")
doctor = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(doctor)
LINKS = importlib.util.spec_from_file_location("skill_links", Path(__file__).resolve().parents[1] / "skill_links.py")
links = importlib.util.module_from_spec(LINKS)
LINKS.loader.exec_module(links)


class SkillsDoctorTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.home = Path(self.tmp.name) / "home"
        self.root = Path(self.tmp.name) / "skills"
        self.home.mkdir()
        self.root.mkdir()

    def skill(self, path, name="sample", description="Use for examples."):
        path.mkdir(parents=True, exist_ok=True)
        (path / "SKILL.md").write_text(
            f"---\nname: {json.dumps(name)}\ndescription: {json.dumps(description)}\n---\nBody is not prompt metadata.\n"
        )

    def test_links_provenance_and_safe_router_fields(self):
        self.skill(self.root / "sample")
        for relative in (
            ".codex/skills",
            ".claude/skills",
            ".config/opencode/skills",
            ".claw-router/accounts/three/skills",
        ):
            target = self.home / relative
            target.mkdir(parents=True)
            (target / "sample").symlink_to(self.root / "sample", target_is_directory=True)
        registry = self.home / ".claw-router/config.json"
        registry.write_text(
            json.dumps(
                {
                    "accounts": [
                        {
                            "name": "three",
                            "provider": "claude",
                            "configDir": str(self.home / ".claw-router/accounts/three"),
                            "secret": "NEVER-EMIT",
                        }
                    ]
                }
            )
        )
        result = doctor.diagnose(self.root, self.home)
        self.assertTrue(result["ok"])
        self.assertEqual(result["runtimes"]["claude-profile:three"]["canonicalCount"], 1)
        self.assertEqual(result["descriptionBudget"]["utf8Bytes"], len("Use for examples."))
        self.assertNotIn("NEVER-EMIT", json.dumps(result))

    def test_dangling_links_and_cycles_fail(self):
        self.skill(self.root / "sample")
        skills = self.home / ".codex/skills"
        skills.mkdir(parents=True)
        (skills / "broken").symlink_to(self.home / "missing")
        (skills / "cycle").symlink_to(skills, target_is_directory=True)
        result = doctor.diagnose(self.root, self.home)
        self.assertFalse(result["ok"])
        self.assertEqual(
            {"dangling-link", "symlink-cycle"}, {i["code"] for i in result["issues"] if i["severity"] == "error"}
        )

    def test_openclaw_managed_overrides_extra_source(self):
        self.skill(self.root / "sample", description="Canonical.")
        self.skill(self.home / ".openclaw/skills/sample", description="Managed.")
        self.skill(self.home / ".agents/skills/sample", description="Personal.")
        result = doctor.diagnose(self.root, self.home)
        known = result["openclawKnownGlobalPrecedence"]
        self.assertEqual(known["skills"][0]["description"], "Personal.")
        self.assertEqual(len(known["overrides"]), 2)

    def test_invalid_metadata_does_not_hide_valid_sibling(self):
        self.skill(self.root / "sample")
        self.skill(self.root / "bad", name="BAD", description="")
        result = doctor.diagnose(self.root, self.home)
        self.assertFalse(result["ok"])
        self.assertEqual(result["descriptionBudget"]["skillCount"], 1)
        self.assertTrue(any(i["code"] == "invalid-metadata" for i in result["issues"]))

    def test_block_scalar_and_portability_warning(self):
        directory = self.root / "01-sample"
        directory.mkdir()
        (directory / "SKILL.md").write_text(
            "---\nname: sample\ndescription: >-\n  First line\n  second line\nmetadata:\n  version: 1\n---\n"
        )
        result = doctor.diagnose(self.root, self.home)
        self.assertTrue(result["ok"])
        self.assertEqual(result["canonical"]["skills"][0]["description"], "First line second line")
        self.assertTrue(any(i["code"] == "portable-directory-name-mismatch" for i in result["issues"]))

    def test_duplicate_metadata_rejected(self):
        directory = self.root / "sample"
        directory.mkdir()
        (directory / "SKILL.md").write_text("---\nname: sample\nname: other\ndescription: Example\n---\n")
        self.assertFalse(doctor.diagnose(self.root, self.home)["ok"])

    def test_inventory_prefers_source_and_counts_each_name_once(self):
        self.skill(self.root / "01-sample", description="Source.")
        self.skill(self.root / ".agents/skills/sample", description="Mirror.")
        self.skill(self.root / "skills/extra", name="extra", description="Second.")
        (self.root / "skills/sample").symlink_to(self.root / "01-sample")
        inventory = doctor.diagnose(self.root, self.home)
        self.assertEqual(inventory["descriptionBudget"]["skillCount"], 2)
        self.assertEqual(inventory["descriptionBudget"]["utf8Bytes"], 14)
        self.assertEqual(len(inventory["canonical"]["sameRootCollisions"]), 2)
        self.assertEqual(inventory["openclawKnownGlobalPrecedence"]["overrides"], [])

    def test_only_bounded_header_is_decoded(self):
        path = self.root / "SKILL.md"
        path.write_bytes(b"---\r\nname: sample\r\ndescription: Good\r\n---\r\n\xff")
        self.assertEqual(doctor.metadata(path), ("sample", "Good"))
        path.write_bytes(b"---\nname: sample\ndescription: Good\n#" + b"a" * 1048576 + b"\n---\n")
        with self.assertRaises(ValueError):
            doctor.metadata(path)

    def test_comments_and_invalid_required_values(self):
        path = self.root / "SKILL.md"
        for raw in ["# missing", "   # missing", '"   "', "'unclosed", "False", "123", "null", "key: value"]:
            path.write_text(f"---\nname: sample\ndescription: {raw}\n---\n")
            with self.subTest(value=raw), self.assertRaises(ValueError):
                doctor.metadata(path)
        for raw in ['"A # B" # comment', "'A # B' # comment", ">- # comment\n  A # B"]:
            path.write_text(f"---\nname: sample\ndescription: {raw}\n---\n")
            self.assertEqual(doctor.metadata(path), ("sample", "A # B"))

    def test_invalid_registry_never_partially_applies(self):
        self.skill(self.root / "sample")
        registry = self.home / ".claw-router/config.json"
        registry.parent.mkdir()
        account = {"name": "one", "provider": "claude", "configDir": "~/accounts/one"}
        for data in [
            {"accounts": [account, account]},
            {"accounts": [account, {**account, "name": "two", "configDir": "../outside"}]},
            {"accounts": {}},
            {"accounts": [{**account, "configDir": str(self.root)}]},
        ]:
            registry.write_text(json.dumps(data))
            result = doctor.diagnose(self.root, self.home)
            self.assertFalse(result["ok"])
            self.assertNotIn("claude-profile:one", result["runtimes"])
            with self.assertRaises(ValueError):
                links.synchronize(self.root, self.home)
            self.assertFalse((self.home / ".codex").exists())

    def test_sync_uses_installed_reader_and_resolves_home(self):
        self.skill(self.root / "sample")
        (self.root / "control-plane").mkdir()
        (self.root / "control-plane/skills-doctor.py").write_text('raise AssertionError("untrusted reader")')
        registry = self.home / ".claw-router/config.json"
        registry.parent.mkdir()
        registry.write_text(
            json.dumps({"accounts": [{"provider": "claude", "name": "one", "configDir": "~/accounts/one"}]})
        )
        self.assertEqual(links.synchronize(self.root, self.home)["linksAdded"], 6)
        self.assertEqual(links.synchronize(self.root, self.home)["linksAdded"], 0)
        self.assertEqual((self.home / "accounts/one/skills/sample").resolve(), (self.root / "sample").resolve())

    def test_manifest_sync_omits_unlisted_entries_and_preserves_overrides(self):
        self.skill(self.root / "01-base", name="base")
        self.skill(self.root / "skills/coordination", name="coordination")
        self.skill(self.root / "skills/draft", name="draft")
        (self.root / "skills/base").symlink_to("../01-base")
        manifest = self.root / ".claude-plugin/plugin.json"
        manifest.parent.mkdir()
        manifest.write_text(json.dumps({"skills": ["./01-base", "./skills/coordination"]}))
        owner = self.home / ".claude/skills/coordination"
        self.skill(owner, name="owner")
        self.assertEqual(links.synchronize(self.root, self.home)["linksAdded"], 9)
        self.assertEqual(links.synchronize(self.root, self.home)["linksAdded"], 0)
        self.assertEqual(doctor.metadata(owner / "SKILL.md")[0], "owner")
        target = self.home / ".agents/skills"
        self.assertEqual({p.name for p in target.iterdir()}, {"01-base", "coordination"})
        self.assertEqual((target / "coordination").resolve(), self.root / "skills/coordination")

    def test_invalid_release_is_rejected_before_writes(self):
        self.skill(self.root / "sample")
        self.skill(self.root / "skills/sample", name="another")
        self.skill(self.root / "skills/shadow", name="sample")
        (self.root / "skills/alias").symlink_to("../sample")
        (self.root / "skills/linked").mkdir()
        (self.root / "skills/linked/SKILL.md").symlink_to(self.root / "sample/SKILL.md")
        manifest = self.root / ".claude-plugin/plugin.json"
        manifest.parent.mkdir()
        for entry in ["./skills/sample", "./skills/shadow", "./skills/alias", "./skills/linked",
                      "./absent", "./sample", "../home", "./skills/../sample", 1]:
            with self.subTest(entry=entry):
                manifest.write_text(json.dumps({"skills": ["./sample", entry]}))
                with self.assertRaises(ValueError):
                    links.synchronize(self.root, self.home)
                self.assertFalse(list(self.home.iterdir()))

    def test_special_entries_and_duplicate_registry_keys(self):
        self.skill(self.root / "sample")
        (self.root / "bad/SKILL.md").mkdir(parents=True)
        registry = self.home / ".claw-router/config.json"
        registry.parent.mkdir()
        registry.write_text('{"accounts":[],"accounts":[]}')
        result = doctor.diagnose(self.root, self.home)
        self.assertEqual(
            {i["code"] for i in result["issues"] if i["severity"] == "error"},
            {"invalid-router-registry", "invalid-metadata"},
        )

    def test_self_referential_root_still_produces_diagnostics(self):
        loop = self.home / "loop"
        loop.symlink_to(loop)
        result = doctor.diagnose(loop, self.home)
        self.assertFalse(result["ok"])
        self.assertEqual(result["canonical"]["root"], str(loop))

    def test_external_alias_is_not_a_canonical_source(self):
        self.skill(self.root / "sample")
        self.skill(self.home / "outside", name="outside")
        (self.root / "outside").symlink_to(self.home / "outside")
        result = doctor.diagnose(self.root, self.home)
        self.assertEqual(result["descriptionBudget"]["skillCount"], 1)
        self.assertFalse(result["ok"])
        self.assertEqual(links.synchronize(self.root, self.home)["skills"], 1)

    def test_destination_links_and_owner_overrides(self):
        self.skill(self.root / "sample")
        managed = self.home / ".openclaw/skills"
        managed.parent.mkdir()
        managed.symlink_to(self.root)
        with self.assertRaises(ValueError):
            links.synchronize(self.root, self.home)
        self.assertFalse((self.home / ".codex").exists())
        managed.unlink()
        managed.mkdir()
        owner = managed / "sample"
        owner.symlink_to(self.home / "absent")
        self.assertEqual(links.synchronize(self.root, self.home)["linksAdded"], 4)
        self.assertEqual(owner.readlink(), self.home / "absent")


if __name__ == "__main__":
    unittest.main()
