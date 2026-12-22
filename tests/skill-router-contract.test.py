"""Exercise the isolated route contract without live providers."""

import importlib.util
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location("skill_router", Path(__file__).parents[1] / "bin" / "skill-router.py")
router = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(router)


class RouteTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.rules = self.root / "rules"
        self.rules.mkdir()
        paths = patch.multiple(
            router,
            PLUGIN_DIR=self.root,
            PACKS_DIR=self.root / "_packs",
            DATA_DIR=self.root,
            DB_PATH=self.root / "skills.db",
            PROJECTS_DIR=self.root / "projects",
        )
        paths.start()
        self.addCleanup(paths.stop)
        environment = patch.dict(router.os.environ, AGENT_SKILLS_DISABLE_EMBEDDINGS="0", AGENT_SKILLS_TELEMETRY_PATH="")
        environment.start()
        self.addCleanup(environment.stop)
        self.rules.joinpath("local.md").write_text(
            "---\ndescription: strawberry\ndependsOn: [rules/base]\n---\nLocal\n"
        )
        self.rules.joinpath("base.md").write_text("Base\n")

    def test_interactive_tools_load_only_applicable_surface_guidance(self):
        safety = "rules/computer-use-safety"
        browser = "rules/browser-automation-routing"
        for rule in (safety, browser):
            self.root.joinpath(rule + ".md").write_text("---\npriority: 2\n---\nGuidance\n")
        cases = {
            "mcp__browsermcp__browser": {safety, browser},
            "mcp__stagehand__observe": {safety, browser},
            "mcp__playwright__browser_snapshot": {safety, browser},
            "mcp__chrome-devtools__take_snapshot": {safety, browser},
            "mcp__cua-driver-extra__browser_click": set(),
            "mcp__cua_driver_fake__click": set(),
            "mcp__browsermcp_test__browser": set(),
        }
        for server in ("cua-driver", "cua_driver"):
            for action in ("click", "get_window_state", "type_text"):
                cases[f"mcp__{server}__{action}"] = {safety}
            for action in ("browser_prepare", "browser_click", "get_browser_state"):
                cases[f"mcp__{server}__{action}"] = {safety, browser}
        for tool, expected in cases.items():
            with self.subTest(tool=tool):
                result = router.cmd_route("", str(self.root), tool=tool, offline=True)
                selected = {row["id"] for row in result["selected"] if row["reason"] == f"tool:{tool}"}
                self.assertEqual(selected & {safety, browser}, expected)
                self.assertEqual(len(router.tool_to_skills(tool)), len(set(router.tool_to_skills(tool))))

    def test_pack_declarations_use_release_rules(self):
        root = router.PACKS_DIR
        self.assertEqual(router.all_packs(), {})
        root.mkdir()
        self.assertEqual(router.resolve_pack("missing"), [])
        pack = root / "demo.yml"
        valid = "name: demo\ndescription: Example\nmembers:\n  - rules/local\n  - bin/check\n  - rules/base\n"
        pack.write_text(valid)
        self.assertEqual(router.all_packs(), {"demo": ["rules/local", "rules/base"]})
        for invalid in (
            valid.replace("demo", "wrong"),
            valid + "  - rules/local\n",
            "members:\n  - rules/base\n" + valid,
            valid.replace("rules/base", "'rules/base'"),
            valid.replace("rules/base", "rules/../base"),
        ):
            pack.write_text(invalid)
            with self.subTest(invalid=invalid), self.assertRaisesRegex(ValueError, "demo.yml"):
                router.all_packs()

    def test_pack_sources_are_local_regular_files(self):
        root = router.PACKS_DIR
        root.mkdir()
        outside = self.root / "other.yml"
        outside.write_text("name: other\ndescription: Example\nmembers:\n  - rules/local\n")
        with self.assertRaises(ValueError):
            router.resolve_pack("../other")
        link = root / outside.name
        link.symlink_to(outside)
        with self.assertRaises(ValueError):
            router.all_packs()
        link.unlink()
        link.mkdir()
        with self.assertRaises(ValueError):
            router.all_packs()
        link.rmdir()
        root.rename(self.root / "elsewhere")
        root.symlink_to(self.root / "elsewhere", target_is_directory=True)
        with self.assertRaises(ValueError):
            router.all_packs()
        with self.assertRaises(ValueError):
            router.resolve_pack("other")

    def test_patterns_reused_without_stale_trigger_results(self):
        with closing(router.sqlite3.connect(":memory:")) as db:
            db.execute("CREATE TABLE skills (id TEXT, triggers TEXT)")
            db.execute("""INSERT INTO skills VALUES ('one', '["open {name}.pdf"]')""")
            router.trigger_pattern.cache_clear()
            self.assertEqual(router.match_triggers("Open report.pdf", db), ["one"])
            self.assertEqual(router.match_triggers("OPEN other.pdf", db), ["one"])
            self.assertEqual(router.trigger_pattern.cache_info().hits, 1)
            for prompt in ("reopen report.pdf", "open x y.pdf", "open xapdf", "open file.pdfx"):
                self.assertEqual(router.match_triggers(prompt, db), [])
            db.execute("""UPDATE skills SET triggers = '["close file"]'""")
            self.assertEqual(router.match_triggers("Open report.pdf", db), [])
            self.assertEqual(router.match_triggers("close file", db), ["one"])
            self.assertEqual(router.trigger_pattern.cache_info().maxsize, 2048)

    def test_phrase_specificity_and_ties_are_independent_of_catalog_order(self):
        with closing(router.sqlite3.connect(":memory:")) as db:
            db.executescript(router.SCHEMA)
            entries = []
            for sid, name, priority, triggers in [
                ("broad", "broad", 2, ["blue"]),
                ("z", "other", 2, ["blue", "blue sky"]),
                ("a", "another", 2, ["blue sky", "blue"]),
                ("named", "blue-sky", 3, ["blue", "blue sky"]),
                ("incidental", "blue-sky", 2, ["unrelated"]),
            ]:
                entries.append(
                    {
                        "id": sid,
                        "type": "skill",
                        "name": name,
                        "path": sid,
                        "description": name,
                        "priority": priority,
                        "paths": [],
                        "pack": "",
                        "depends_on": [],
                        "triggers": triggers,
                        "body": "x" * 40,
                    }
                )
            for order in (entries, entries[::-1]):
                router.publish_index(db, order, {})
                with patch.object(router, "DEFAULT_BUDGET_TOKENS", 30):
                    result = router._route_snapshot(
                        db, "Blue Sky", str(self.root), False, "", "", None, "initial", True
                    )
                self.assertEqual(result["shortlist"], ["named", "a", "z"])

    def test_requested_group_precedes_pack_fill_after_reservations(self):
        with closing(router.sqlite3.connect(":memory:")) as conn:
            conn.executescript(router.SCHEMA)
            entries = []
            choices = []
            for sid, reason, cost, priority in [
                ("always", "tier-1 always", 3, 1),
                ("recovery", "pack:website-build", 2, 3),
                ("direct", "trigger-match", 4, 3),
                ("base", "dependency:direct", 1, 3),
                ("indirect", "pack:ai", 1, 2),
            ]:
                choices.append((sid, reason))
                entries.append(
                    {
                        "id": sid,
                        "type": "rule",
                        "path": sid,
                        "name": sid,
                        "description": sid,
                        "priority": priority,
                        "paths": [],
                        "pack": "",
                        "triggers": [],
                        "body": "x" * (4 * cost),
                        "depends_on": ["base"] if sid == "direct" else [],
                    }
                )
            router.publish_index(conn, entries, {})
            for order in (choices, choices[::-1]):
                self.assertCountEqual(
                    router.apply_budget(order, conn, 10, ("recovery",)), ["always", "recovery", "direct", "base"]
                )
                self.assertCountEqual(
                    router.apply_budget(order, conn, 9, ("recovery",)), ["always", "recovery", "indirect"]
                )

    def test_publishing_another_catalog_does_not_change_an_active_route(self):
        def replace_catalog(cwd):
            for path in self.rules.iterdir():
                path.unlink()
            self.rules.joinpath("other.md").write_text("---\npriority: 1\n---\nDifferent checkout\n")
            router.cmd_sync_metadata(quiet=True)
            return {"cwd": cwd, "concerns": []}

        with patch.object(router, "cmd_fingerprint", side_effect=replace_catalog):
            result = router.cmd_route("strawberry", str(self.root), offline=True)
        self.assertEqual({s["id"] for s in result["selected"]}, {"rules/local", "rules/base"})
        self.assertEqual(result["total_tokens"], 2)
        self.assertEqual(router.check_index()["entries"], 1)

    def test_empty_index_skips_embedding_provider(self):
        with patch.object(router, "get_secret", return_value=None) as provider:
            result = router.cmd_route("strawberry", str(self.root))
        provider.assert_not_called()
        self.assertIn("rules/local", result["shortlist"])

    def test_low_scores_fall_back_to_local_retrieval(self):
        with patch.object(router, "embedding_topk", return_value=[("rules/base", 0.35)]):
            result = router.cmd_route("strawberry", str(self.root))
        self.assertIn("rules/local", result["shortlist"])

    def test_qualified_match_keeps_semantic_selection(self):
        with patch.object(router, "embedding_topk", return_value=[("rules/base", 0.8)]):
            result = router.cmd_route("strawberry", str(self.root))
        self.assertEqual(result["shortlist"], ["rules/base"])
        self.assertEqual(result["selected"][0]["reason"], "semantic(0.80)")

    def test_tied_vectors_use_stable_identifier_order(self):
        router.cmd_sync_metadata(quiet=True)
        with (
            closing(router.db_open()) as db,
            patch.object(router, "EMBED_DIM", 2),
            patch.object(router, "get_secret", return_value="fixture"),
            patch.object(router, "embed_text", return_value=[1, 0]),
        ):
            db.execute("UPDATE skills SET embedding='[1,0]'")
            db.execute("PRAGMA reverse_unordered_selects=ON")
            self.assertEqual(router.embedding_topk("query", db, k=1), [("rules/base", 1.0)])

    def test_invalid_route_options_do_not_dispatch(self):
        with patch.object(router, "cmd_route", return_value={}) as dispatch:
            for args in (
                ["--tenant"],
                ["--offlinee"],
                ["--pass", "initial", "--pass", "post-research"],
                ["--environment", "--offline"],
            ):
                with self.subTest(args=args), self.assertRaises(ValueError):
                    router.main(["router", "route", "topic", *args])
            with self.assertRaises(ValueError):
                router.main(["router", "route", "x" * 65537, "--offline"])
            with self.assertRaises(ValueError):
                router.main(["router", "route", "--offline"])
            dispatch.assert_not_called()

    def test_duplicate_research_fields_are_rejected_even_when_nested(self):
        path = self.root / "evidence.json"
        path.write_text('{"evidence":[{"id":"first","id":"second"}]}')
        with self.assertRaisesRegex(ValueError, "duplicate"):
            router.load_routable_evidence(str(path))


if __name__ == "__main__":
    unittest.main()
