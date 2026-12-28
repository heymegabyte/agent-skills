"""Regression tests for policy wiring checks, not application integration tests."""

from __future__ import annotations

import importlib.util
import json
import shutil
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("platform_policy", ROOT / "scripts/check-platform-policy.py")
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class PolicyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        manifest = json.loads((ROOT / "reference/platform-stack.json").read_text())
        paths = [
            *MODULE.RULES,
            *MODULE.PACKS.values(),
            *manifest["distributionFiles"],
            *MODULE.ENTRYPOINTS,
            "package.json",
            "scripts/check-platform-policy.py",
            "bin/lib/skill_metadata.py",
            "bin/lib/pack_contract.py",
        ]
        for path in paths:
            target = self.root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / path, target)

    def patch_json(self, name, transform):
        path = self.root / name
        data = json.loads(path.read_text())
        transform(data)
        path.write_text(json.dumps(data))

    def test_valid_wiring(self):
        self.assertEqual(MODULE.validate(self.root), [])

    def test_runtime_policy_date_and_membership(self):
        name = "rules/browser-desktop-runtime-corrections.md"
        self.assertIn(name, MODULE.RULES)
        path = self.root / name
        original = path.read_text()
        path.write_text(original.replace("2026-11-27", "2026-11-26", 1))
        self.assertIn(f"{name}: expected last_reviewed 2026-11-27", MODULE.validate(self.root))
        path.write_text(original)
        pack = self.root / "_packs/platform.yml"
        pack.write_text(pack.read_text().rstrip() + "\n  - rules/unreviewed-runtime\n")
        self.assertIn("rules/unreviewed-runtime: unexpected platform pack member", MODULE.validate(self.root))

    def test_verified_oauth_review_date(self):
        name = "rules/oauth-client-provisioning.md"
        path = self.root / name
        original = path.read_text()
        field = "last_reviewed: 2026-12-23"
        self.assertEqual(original.count(field), 1)
        for value in ("2026-12-23", '"2026-12-23"', "'2026-12-23'"):
            with self.subTest(value=value):
                path.write_text(original.replace(field, "last_reviewed: " + value))
                self.assertEqual(MODULE.validate(self.root), [])

        for date in ("2026-12-21", "2026-12-24"):
            with self.subTest(date=date):
                path.write_text(original.replace(field, "last_reviewed: " + date))
                self.assertIn(f"{name}: expected last_reviewed 2026-12-23", MODULE.validate(self.root))

    def test_reject_unapproved_review_or_misplaced_metadata(self):
        name = "rules/platform-agent-ui.md"
        path = self.root / name
        original = path.read_text()
        field = "last_reviewed: 2026-10-31"
        self.assertIn(field, original)
        for case, content in {
            "earlier": original.replace(field, "last_reviewed: 2026-10-30"),
            "later": original.replace(field, "last_reviewed: 2026-11-01"),
            "invalid": original.replace(field, "last_reviewed: 2026-02-30"),
            "quote mismatch": original.replace(field, 'last_reviewed: "2026-10-31'),
            "duplicate": original.replace(field, field + "\n" + field),
            "body date": original.replace(field, "") + "\n" + field,
            "body pack": original.replace('pack: "platform"', "") + "\npack: platform",
            "missing opening": original.removeprefix("---\n"),
            "missing closing": original.replace("\n---\n", "\n", 1),
        }.items():
            with self.subTest(case=case):
                path.write_text(content)
                self.assertTrue(any(error.startswith(name + ":") for error in MODULE.validate(self.root)))

    def test_all_mandatory_choices_reject_drift(self):
        for key in MODULE.EXPECTED:
            with self.subTest(choice=key):
                path = self.root / "reference/platform-stack.json"
                original = path.read_text()
                self.patch_json("reference/platform-stack.json", lambda d, key=key: d["choices"].update({key: "wrong"}))
                self.assertIn(f"Mandatory choice drift: {key}", MODULE.validate(self.root))
                path.write_text(original)

    def test_invalid_policy_fields(self):
        name = "reference/platform-stack.json"
        path = self.root / name
        original = path.read_text()
        for label, mutate in [
            ("missing tier", lambda d: d["defaultThemeToolsLibraries"].pop("coreWorkspace")),
            ("swapped tiers", lambda d: self.swap_tiers(d["defaultThemeToolsLibraries"])),
            ("repeated package", lambda d: d["defaultThemeToolsLibraries"]["coreWorkspace"].append("@theme.tools/ui")),
            ("malformed package", lambda d: d["defaultThemeToolsLibraries"]["coreWorkspace"].append({})),
            ("host assumption", lambda d: d["sync"].update(assumesHostUpdated=True)),
            ("numeric boolean", lambda d: d["sync"].update(createsSchedule=0)),
            ("consumer fork", lambda d: d["catalog"].update(consumerForks=True)),
            ("missing gate", lambda d: d["requiredGates"].remove("rollback")),
            ("repeated status", lambda d: d["statuses"].append("verified")),
            ("missing telemetry", lambda d: d["observability"].remove("Sentry")),
            ("wrong choices type", lambda d: d.update(choices=None)),
            ("upstream substitution", lambda d: d.update(upstream=d["research"])),
            ("duplicate distribution", lambda d: d["distributionFiles"].append(d["prompt"])),
            ("review date", lambda d: d.update(reviewedAt="2026-02-30")),
        ]:
            with self.subTest(label=label):
                path.write_text(original)
                self.patch_json(name, mutate)
                self.assertTrue(MODULE.validate(self.root), label)

    @staticmethod
    def swap_tiers(tiers):
        core, utilities = tiers["coreWorkspace"], tiers["foundationalUtilities"]
        core[0], utilities[0] = utilities[0], core[0]

    def test_reordered_libraries(self):
        self.patch_json(
            "reference/platform-stack.json", lambda d: d["defaultThemeToolsLibraries"]["coreWorkspace"].reverse()
        )
        self.assertEqual(MODULE.validate(self.root), [])

    def test_duplicate_json_keys(self):
        path = self.root / "reference/platform-stack.json"
        path.write_text('{"schemaVersion": 1,' + path.read_text()[1:])
        self.assertTrue(any("duplicate" in e for e in MODULE.validate(self.root)))

    def test_package_check_must_run(self):
        self.patch_json("package.json", lambda d: d["scripts"].update({"check:platform-policy": "true"}))
        self.assertTrue(MODULE.validate(self.root))

    def test_invalid_package_files(self):
        self.patch_json("package.json", lambda d: d.update(files=None))
        self.assertTrue(MODULE.validate(self.root))

    def test_missing_scope(self):
        self.patch_json("reference/platform-stack.json", lambda d: d["scope"].remove("pdf.kitchen"))
        self.assertIn("Product scope drift", MODULE.validate(self.root))

    def test_unsupported_schema(self):
        for unsupported in [1, 3, 2.0, "2"]:
            with self.subTest(schema=unsupported):
                self.patch_json(
                    "reference/platform-stack.json", lambda d, value=unsupported: d.update(schemaVersion=value)
                )
                self.assertIn("Unsupported policy schemaVersion", MODULE.validate(self.root))

    def test_retired_scope_cannot_return(self):
        self.patch_json("reference/platform-stack.json", lambda d: d["scope"].append("linkbl.ink"))
        self.assertIn("Product scope drift", MODULE.validate(self.root))

    def test_duplicate_scope_is_invalid(self):
        self.patch_json("reference/platform-stack.json", lambda d: d["scope"].append("status.charity"))
        self.assertIn("Product scope drift", MODULE.validate(self.root))

    def test_missing_migration_source(self):
        self.patch_json("reference/platform-stack.json", lambda d: d.update(migrationSources=[]))
        self.assertIn("Migration source drift", MODULE.validate(self.root))

    def test_wrong_module_order(self):
        self.patch_json("reference/platform-stack.json", lambda d: d["rules"].reverse())
        self.assertIn("Required policy modules drift", MODULE.validate(self.root))

    def test_wrong_platform_pack_path(self):
        self.patch_json("reference/platform-stack.json", lambda d: d.update(pack="_packs/core.yml"))
        self.assertIn("Platform pack path drift", MODULE.validate(self.root))

    def test_missing_cross_pack_members(self):
        for rule, pack in [
            ("theme-tools-canonical-components", "design"),
            ("total-convergence-and-openspec-handoff", "core"),
        ]:
            with self.subTest(pack=pack):
                path = self.root / f"_packs/{pack}.yml"
                path.write_text(path.read_text().replace(f"  - rules/{rule}\n", ""))
                self.assertIn(f"rules/{rule}.md: absent from {pack} pack", MODULE.validate(self.root))

    def test_manifest_distribution_omission(self):
        self.patch_json("reference/platform-stack.json", lambda d: d["distributionFiles"].remove(d["prompt"]))
        self.assertIn("Policy distributionFiles omits prompts/platform-convergence.md", MODULE.validate(self.root))

    def test_platform_checks_the_complete_declaration(self):
        path = self.root / "_packs/platform.yml"
        source = path.read_text()
        for candidate in [
            source.replace("name: platform", "name: core"),
            source + "  - rules/platform-agent-ui\n",
            source + "  - bin/check-skill-length\n",
            source + "  - 01-example\n",
        ]:
            with self.subTest(member=candidate.splitlines()[-1]):
                path.write_text(candidate)
                self.assertTrue(MODULE.validate(self.root))

    def test_platform_rejects_a_linked_pack_and_missing_shared_reader(self):
        path = self.root / "_packs/platform.yml"
        moved = path.rename(self.root / "copy.yml")
        path.symlink_to(moved)
        self.assertTrue(any("invalid pack declaration" in error for error in MODULE.validate(self.root)))
        path.unlink()
        moved.rename(path)
        (self.root / "bin/lib/pack_contract.py").unlink()
        self.assertTrue(any(e.startswith("bin/lib/pack_contract.py:") for e in MODULE.validate(self.root)))

    def test_missing_pack_member(self):
        path = self.root / "_packs/platform.yml"
        path.write_text(path.read_text().replace("  - rules/platform-agent-ui\n", ""))
        self.assertTrue(any("absent from platform pack" in e for e in MODULE.validate(self.root)))

    def test_wrong_frontmatter_pack(self):
        path = self.root / MODULE.RULES[0]
        path.write_text(path.read_text().replace('pack: "platform"', 'pack: "wrong"'))
        self.assertTrue(any("wrong or missing pack" in e for e in MODULE.validate(self.root)))

    def test_distribution_omission(self):
        self.patch_json("package.json", lambda d: d["files"].remove("prompts/platform-convergence.md"))
        self.assertIn("Distribution excludes prompts/platform-convergence.md", MODULE.validate(self.root))

    def test_missing_metadata_parser(self):
        (self.root / "bin/lib/skill_metadata.py").unlink()
        self.assertTrue(any(e.startswith("bin/lib/skill_metadata.py:") for e in MODULE.validate(self.root)))

    def test_missing_entrypoint(self):
        for entrypoint in MODULE.ENTRYPOINTS:
            with self.subTest(entrypoint=entrypoint):
                (self.root / entrypoint).write_text("No policy route here.\n")
                self.assertIn(f"{entrypoint}: missing scoped policy entrypoint", MODULE.validate(self.root))

    def test_missing_source(self):
        (self.root / "reference/platform-research-2026-10-31.md").unlink()
        self.assertTrue(MODULE.validate(self.root))

    def test_invalid_json(self):
        (self.root / "reference/remotion-upstream.json").write_text("{broken")
        self.assertTrue(any("invalid JSON object" in e for e in MODULE.validate(self.root)))

    def test_mutable_upstream_pin(self):
        self.patch_json("reference/remotion-upstream.json", lambda d: d.update(commit="main"))
        self.assertTrue(any("full immutable SHA" in e for e in MODULE.validate(self.root)))

    def test_unreviewed_vendoring(self):
        self.patch_json("reference/remotion-upstream.json", lambda d: d.update(vendored=True))
        self.assertIn("Upstream reuse mode requires explicit review", MODULE.validate(self.root))

    def test_remotion_review_is_bound_to_one_source_and_manual_refresh(self):
        path = self.root / "reference/remotion-upstream.json"
        original = json.loads(path.read_text())
        for field, value in [
            ("schemaVersion", True),
            ("repository", "other/skills"),
            ("reviewedAt", "2026-02-30"),
            ("routerPath", "../SKILL.md"),
            ("routerVersion", "4.0.0"),
            ("commit", "a" * 40),
            ("routerBlob", "b" * 40),
            ("commit", int("1" * 40)),
            ("localRule", "other.md"),
            ("licenseReview", " "),
            ("guidance", ["preview-before-export"] * 6),
            ("refresh", None),
            ("refresh", {**original["refresh"], "autoVendor": True}),
            ("refresh", {**original["refresh"], "autoVendor": 0}),
            ("refresh", {**original["refresh"], "trigger": "always"}),
            ("refresh", {**original["refresh"], "steps": []}),
        ]:
            with self.subTest(field=field, value=value):
                path.write_text(json.dumps({**original, field: value}))
                self.assertTrue(any("Remotion" in e for e in MODULE.validate(self.root)))

    def test_escaping_reference(self):
        self.patch_json("reference/platform-stack.json", lambda d: d.update(research="../../outside.md"))
        self.assertTrue(any("Path escapes repository" in e for e in MODULE.validate(self.root)))


if __name__ == "__main__":
    unittest.main()
