import hashlib
import importlib.util
import json
import os
import site
import sqlite3
import sys
import tempfile
import unittest
from contextlib import ExitStack
from pathlib import Path
from unittest.mock import patch

ROUTER_PATH = Path(__file__).resolve().parents[1] / "skill-router.py"
SPEC = importlib.util.spec_from_file_location("skill_router", ROUTER_PATH)
router = importlib.util.module_from_spec(SPEC)
# Router defaults depend on the environment at import time.
TEST_ENV = {
    "PATH": os.environ.get("PATH", ""),
    "PYTHONUSERBASE": site.getuserbase(),
    "AGENT_SKILLS_DISABLE_EMBEDDINGS": "1",
}
with patch.dict(os.environ, TEST_ENV, clear=True), patch.object(sys, "path", sys.path.copy()):
    SPEC.loader.exec_module(router)


def stop_worker(worker):
    if worker.poll() is None:
        worker.kill()
    worker.wait()


class LocalCredentialsTest(unittest.TestCase):
    def test_failed_helper_stdout_is_not_a_secret(self):
        result = router.subprocess.CompletedProcess([], 1, stdout="failed lookup")
        with patch.object(router.subprocess, "run", return_value=result):
            self.assertIsNone(router.get_secret("CLOUDFLARE_API_TOKEN"))


class SkillRouterTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        stack = ExitStack()
        self.addCleanup(stack.close)
        root = Path(self.temp.name)
        stack.enter_context(patch.dict(os.environ, {**TEST_ENV, "HOME": str(root)}, clear=True))
        self.skills = root / "skills"
        self.data = root / "data"
        self.projects = root / "projects"
        (self.skills / "rules").mkdir(parents=True)
        (self.skills / "_packs").mkdir()
        stack.enter_context(
            patch.multiple(
                router,
                PLUGIN_DIR=self.skills,
                PACKS_DIR=self.skills / "_packs",
                DATA_DIR=self.data,
                PROJECTS_DIR=self.projects,
                DB_PATH=self.data / "skills.db",
            )
        )
        # Keep even accidental provider calls offline. Individual tests supply explicit fakes.
        for name in ("get_secret", "urlopen"):
            guard = stack.enter_context(patch.object(router, name, side_effect=AssertionError(name)))
            self.addCleanup(guard.assert_not_called)
        clock = stack.enter_context(patch.object(router, "time", wraps=router.time))
        clock.time.return_value = 1797206400  # 2026-12-14 UTC, inside the fixture validity period.

    def open_db(self):
        connection = router.db_open()
        self.addCleanup(connection.close)
        return connection

    def write_rule(self, name="sample", trigger="optimize {domain}", depends_on=None):
        dependencies = ""
        if depends_on:
            dependencies = "dependsOn:\n" + "".join(f'  - "{item}"\n' for item in depends_on)
        (self.skills / "rules" / f"{name}.md").write_text(
            f'---\nname: "{name}"\npriority: 2\npack: "core"\ntriggers:\n  - "{trigger}"\npaths:\n  - "*.example"\n{dependencies}---\n\n# {name}\n'
        )

    def write_evidence(self, **overrides):
        artifact = {
            "schemaVersion": "1.0.0",
            "artifactId": "artifact:test",
            "tenantId": "tenant:test",
            "environmentId": "environment:test",
            "generatedAt": "2026-11-22T00:00:00Z",
            "expiresAt": "2099-01-01T00:00:00Z",
            "readiness": "locally_tested",
            "evidence": [
                {
                    "id": "evidence:billing",
                    "skillIds": ["rules/billing-guide"],
                    "routingTags": ["billing-guide"],
                    "sourceVersion": "docs@abc123",
                    "researchDate": "2026-11-22",
                    "citationIds": ["citation:one"],
                    "confidence": 0.9,
                    "contradictionIds": [],
                }
            ],
            "contradictions": [],
            "unresolvedQuestions": [],
            "budgetStatus": "within_budget",
        }
        artifact.update(overrides)
        canonical = json.dumps(artifact, sort_keys=True, separators=(",", ":"))
        artifact["integrityDigest"] = hashlib.sha256(canonical.encode()).hexdigest()
        path = Path(self.temp.name) / "evidence.json"
        path.write_text(json.dumps(artifact))
        return path

    def test_source_root_defaults_to_router_checkout(self):
        self.assertEqual(router.SOURCE_ROOT, ROUTER_PATH.parents[1])
        self.assertEqual(router.DEFAULT_BUDGET_TOKENS, 200_000)

    def test_routable_evidence_schema_requires_environment_and_nested_citations(self):
        schema_path = ROUTER_PATH.parents[1] / "schemas" / "routable-research-evidence.schema.json"
        schema = json.loads(schema_path.read_text())
        self.assertIn("environmentId", schema["required"])
        self.assertEqual(schema["properties"]["schemaVersion"]["const"], "1.0.0")
        self.assertIn("citationIds", schema["$defs"]["evidenceItem"]["required"])

    def test_route_cli_passes_tenant_and_environment_scope(self):
        with patch.object(router, "cmd_route", return_value={"selected": []}) as routed:
            self.assertEqual(
                router.main(
                    [
                        "skill-router.py",
                        "route",
                        "investigate",
                        "--evidence",
                        "/tmp/evidence.json",
                        "--pass",
                        "post-research",
                        "--tenant",
                        "tenant:test",
                        "--environment",
                        "environment:test",
                        "--offline",
                    ]
                ),
                0,
            )
        routed.assert_called_once_with(
            "investigate",
            evidence_path="/tmp/evidence.json",
            route_pass="post-research",
            expected_tenant="tenant:test",
            expected_environment="environment:test",
            offline=True,
        )

    def test_cli_rejects_invalid_options_before_routing(self):
        with patch.object(router, "cmd_route") as routed:
            for args in (
                ["--offline"],
                ["ok", "--pass"],
                ["ok", "--tool", "a", "--tool", "b"],
                ["ok", "--unknown"],
                ["x" * 65537],
            ):
                with self.subTest(option=args[-1][:20]), self.assertRaises(ValueError):
                    router.main(["skill-router.py", "route", *args])
            routed.assert_not_called()

    def test_pack_names_match_words_and_skip_command_helpers(self):
        self.write_rule(name="guide", trigger="unused")
        for pack in ("ai", "core", "website-build"):
            (router.PACKS_DIR / f"{pack}.yml").write_text(
                f"name: {pack}\ndescription: Sample\nmembers:\n  - rules/guide\n  - bin/check-skill-length\n"
            )
        for prompt in ("email maintenance", "scorecard", "availability", "website builder", "aide", "testing_ai"):
            result = router.cmd_route(prompt, cwd=self.temp.name)
            self.assertEqual([], result["selected"], prompt)
        for prompt, pack in (
            ("Use AI.", "ai"),
            ("core", "core"),
            ("website-build", "website-build"),
            ("Website   Build!", "website-build"),
        ):
            result = router.cmd_route(prompt, cwd=self.temp.name)
            self.assertEqual(result["selected"][0]["reason"], f"pack:{pack}")
            self.assertNotIn("bin/check-skill-length", result["dropped_for_budget"])

    def test_all_tool_routes_resolve_before_budgeting(self):
        root = ROUTER_PATH.parents[1]
        for pattern, targets in router.TOOL_TO_SKILLS.items():
            for target in targets:
                path = root / (target + ".md" if target.startswith("rules/") else target + "/SKILL.md")
                self.assertTrue(path.is_file(), (pattern, target))
        self.assertIn("rules/payments", router.tool_to_skills("mcp__stripe__list"))
        for command in ("npm test", "npm run e2e"):
            self.assertIn("rules/e2e-testing", router.tool_to_skills("Bash", command))

    def test_playwright_tool_routes_to_consolidated_e2e_contract(self):
        for tool_prefix in ("mcp__playwright__", "mcp__plugin_playwright_"):
            selected = router.TOOL_TO_SKILLS[tool_prefix]
            self.assertIn("rules/e2e-testing", selected)
            self.assertNotIn("rules/e2e-tdd-organization", selected)
            self.assertNotIn("rules/e2e-visual-inspection", selected)

    def test_wildcard_trigger_matches_one_token_and_respects_boundaries(self):
        self.write_rule()
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        self.assertEqual(router.match_triggers("optimize acme.dev", conn), ["rules/sample"])
        self.assertEqual(router.match_triggers("reoptimize acme.dev", conn), [])
        conn.close()

    def test_inline_frontmatter_lists_participate_in_routing(self):
        path = self.skills / "rules" / "inline.md"
        path.write_text(
            '---\nname: "inline"\npriority: 3\npack: "core"\ntriggers: ["exact phrase", "second"]\npaths: ["concern:inline"]\ndependsOn: ["rules/base"]\n---\n# Inline\n'
        )
        self.write_rule(name="base", trigger="base")
        discovered = {item["id"]: item for item in router.discover_skills()}
        self.assertEqual(discovered["rules/inline"]["triggers"], ["exact phrase", "second"])
        self.assertEqual(discovered["rules/inline"]["paths"], ["concern:inline"])
        self.assertEqual(discovered["rules/inline"]["depends_on"], ["rules/base"])
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        self.assertIn("rules/inline", router.match_triggers("use exact phrase now", conn))
        conn.close()

    def test_path_matching_uses_globs_not_substrings(self):
        self.assertTrue(router.path_match(["*.example"], {"cwd": "/tmp/shop.example"}))
        self.assertFalse(router.path_match(["*.example"], {"cwd": "/tmp/shop.example.backup"}))

    def test_metadata_sync_prunes_deleted_rules(self):
        self.write_rule()
        router.cmd_sync_metadata(quiet=True)
        (self.skills / "rules" / "sample.md").unlink()
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        self.assertEqual(conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0], 0)
        conn.close()

    def test_frontmatter_change_updates_source_digest(self):
        self.write_rule(trigger="first phrase")
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        before = conn.execute("SELECT value FROM meta WHERE key='source_digest'").fetchone()[0]
        conn.close()
        self.write_rule(trigger="second phrase")
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        after = conn.execute("SELECT value FROM meta WHERE key='source_digest'").fetchone()[0]
        conn.close()
        self.assertNotEqual(before, after)

    def test_dependency_change_updates_source_digest(self):
        self.write_rule(name="base", trigger="base")
        self.write_rule(name="feature", trigger="feature")
        before = router.source_digest(router.discover_skills())
        self.write_rule(name="feature", trigger="feature", depends_on=["rules/base"])
        after = router.source_digest(router.discover_skills())
        self.assertNotEqual(before, after)

    def test_missing_description_is_derived_for_routing(self):
        self.write_rule(name="derived", trigger="unrelated")
        path = self.skills / "rules" / "derived.md"
        path.write_text(path.read_text().replace("# derived", "# Durable invoice reconciliation"))
        discovered = {item["id"]: item for item in router.discover_skills()}
        self.assertEqual(discovered["rules/derived"]["description"], "Durable invoice reconciliation")

    def test_cache_keys_preserve_exact_identity_and_canonical_paths(self):
        path = router.session_cache_path
        self.assertNotEqual(path("/tmp/a/b"), path("/tmp/a-b"))
        self.assertNotEqual(path("/tmp/a", "a/b"), path("/tmp/a", "a-b"))
        self.assertEqual(path("/tmp/a/../b"), path("/tmp/b"))
        path("..").resolve().relative_to(self.projects.resolve())
        self.assertLess(len(path(".", "x" * 2000).name), 256)

    def test_cache_bad_history_never_breaks_routing_or_tracking(self):
        self.write_rule()
        cwd = str(self.skills)
        path = router.session_cache_path(cwd)
        path.parent.mkdir(parents=True)
        now = int(router.time.time())
        for bad in (
            b"\xff",
            b"{",
            b"null",
            b"[]",
            b"{}",
            b'{"active": 1}',
            json.dumps({"active": [[]], "updated_at": now}).encode(),
            json.dumps({"active": ["rules/sample"], "updated_at": now + 500}).encode(),
        ):
            with self.subTest(bad=bad):
                path.write_bytes(bad)
                self.assertFalse(router.cmd_route("", cwd, cache_only=True)["selected"])
                router.cmd_track("new", cwd)
                self.assertEqual(json.loads(path.read_text())["active"], ["new"])

    def test_idle_boundary_and_catalog_removal(self):
        self.write_rule()
        cwd = str(self.skills)
        with patch.object(router.time, "time", return_value=100000):
            router.cmd_track("rules/sample", cwd)
            router.cmd_track("removed", cwd)
        with patch.object(router.time, "time", return_value=186399):
            result = router.cmd_route("", cwd, cache_only=True)
            self.assertEqual(result["selected"][0]["reason"], "session-cache")
            self.assertNotIn("removed", result["dropped_for_budget"])
        with patch.object(router.time, "time", return_value=186400):
            self.assertFalse(router.cmd_route("", cwd, cache_only=True)["selected"])
            router.cmd_track("new", cwd)
            self.assertEqual(json.loads(router.session_cache_path(cwd).read_text())["active"], ["new"])

    def test_failed_cache_replace_preserves_previous_file(self):
        router.cmd_track("one")
        path = router.session_cache_path(router.os.getcwd())
        before = set(path.parent.iterdir())
        with patch.object(router.os, "replace", side_effect=OSError):
            with self.assertRaises(OSError):
                router.cmd_track("two")
        self.assertEqual(set(path.parent.iterdir()), before)
        self.assertEqual(json.loads(path.read_text())["active"], ["one"])

    def test_parallel_track_merges_real_processes(self):
        env = dict(router.os.environ, AGENT_SKILLS_STATE_ROOT=str(self.projects.parent))
        ids = [f"rule-{index}" for index in range(12)]
        workers = []
        for sid in ids:
            worker = router.subprocess.Popen(
                [sys.executable, "-B", str(ROUTER_PATH), "track", sid, "--cwd", str(self.skills)],
                env=env,
            )
            self.addCleanup(stop_worker, worker)
            workers.append(worker)
        self.assertEqual([worker.wait(timeout=20) for worker in workers], [0] * len(ids))
        data = json.loads(router.session_cache_path(str(self.skills)).read_text())
        self.assertCountEqual(data["active"], ids)

    def test_session_cache_uses_session_identity_and_ttl_metadata(self):
        with patch.dict(os.environ, AGENT_SKILLS_SESSION_ID="test-session"):
            router.cmd_track("rules/sample", "/tmp/project")
            router.cmd_track("rules/sample", "/tmp/project")
            path = router.session_cache_path("/tmp/project")
            self.assertIn("test-session", path.name)
            data = json.loads(path.read_text())
            self.assertEqual(data, {"active": ["rules/sample"], "updated_at": 1797206400})
        self.assertFalse(router.session_cache_path("/tmp/project").exists())

    def test_cache_identity_cannot_escape_projects_directory(self):
        with patch.dict(os.environ, AGENT_SKILLS_SESSION_ID="../../outside"):
            path = router.session_cache_path("../../project")
            path.resolve().relative_to(router.PROJECTS_DIR.resolve())
            self.assertNotIn("..", path.name)

    def test_keyless_lexical_fallback_finds_relevant_rule(self):
        self.write_rule(name="billing-guide", trigger="subscription invoice")
        self.write_rule(name="generic-guide", trigger="fix account")
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        results = router.lexical_topk("fix subscription invoice", conn)
        conn.close()
        self.assertEqual(results[0][0], "rules/billing-guide")
        self.assertGreater(results[0][1], results[1][1])

    def test_bm25_ambiguity_is_deterministic(self):
        self.write_rule(name="alpha", trigger="shared ambiguous phrase")
        self.write_rule(name="beta", trigger="shared ambiguous phrase")
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        first = router.lexical_topk("shared ambiguous phrase", conn)
        second = router.lexical_topk("shared ambiguous phrase", conn)
        conn.close()
        self.assertEqual(first, second)
        self.assertEqual([item[0] for item in first[:2]], ["rules/alpha", "rules/beta"])

    def test_unrelated_terms_do_not_change_lexical_ranking(self):
        self.write_rule(name="alpha")
        self.write_rule(name="beta")
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        plain = router.lexical_topk("alpha beta", conn)
        self.assertEqual(len(plain), 2)
        noisy = " ".join(f"unrelated{i}" for i in range(5000))
        self.assertEqual(router.lexical_topk(noisy + " beta alpha beta", conn), plain)

    def test_embedding_requires_explicit_account_and_token(self):
        with patch.object(router, "get_secret", return_value=None) as helper, patch.object(router, "urlopen") as opened:
            for env in ({}, {"CLOUDFLARE_ACCOUNT_ID": "test"}, {"CF_ACCOUNT_ID": "../bad", "CF_API_TOKEN": "t"}):
                with patch.dict(os.environ, env), self.assertRaises(ValueError):
                    router.embed_text("prompt")
            opened.assert_not_called()
            self.assertNotIn("CLOUDFLARE_API_KEY", [call.args[0] for call in helper.call_args_list])

    def test_embedding_validates_provider_status_and_precedence(self):
        env = {"CLOUDFLARE_ACCOUNT_ID": "primary", "CF_ACCOUNT_ID": "other", "CLOUDFLARE_API_TOKEN": "scoped"}
        with patch.dict(os.environ, env), patch.object(router, "urlopen") as opened:
            response = opened.return_value.__enter__.return_value
            for body in (
                b'{"success":false,"result":{"data":[[1.0]]}}',
                b'{"success":true,"result":{"data":[]}}',
                b'{"result":{"data":[[1.0]]}}',
                b'{"success":true,"errors":["failure"],"result":{"data":[[1.0]]}}',
                b"null",
            ):
                response.read.return_value = body
                with self.assertRaises(ValueError):
                    router.embed_text("hello")
            response.read.return_value = b'{"success":true,"result":{"data":[[1.0]]}}'
            self.assertEqual(router.embed_text("hello"), [1.0])
            request = opened.call_args.args[0]
            self.assertIn("/accounts/primary/", request.full_url)
            self.assertEqual(request.get_header("Authorization"), "Bearer scoped")

    def test_embedding_uses_scoped_token_without_hardcoded_account_identity(self):
        original_secret = router.get_secret
        router.get_secret = lambda key: {"CLOUDFLARE_ACCOUNT_ID": "account-id"}.get(key)

        class Response:
            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def read(self):
                return b'{"success":true,"result":{"data":[[0.1,0.2]]}}'

        try:
            with patch.object(router, "urlopen", return_value=Response()) as opened:
                self.assertEqual(router.embed_text("hello", "scoped-token"), [0.1, 0.2])
            request = opened.call_args.args[0]
            self.assertEqual(request.get_header("Authorization"), "Bearer scoped-token")
            self.assertNotIn("Authorization", request.headers)
            self.assertIsNone(request.get_header("X-auth-email"))
            self.assertIn("/accounts/account-id/", request.full_url)
        finally:
            router.get_secret = original_secret

    def test_fingerprint_detects_better_auth_nx_bun_and_monorepo(self):
        project = Path(self.temp.name) / "project"
        project.mkdir()
        (project / "package.json").write_text(
            json.dumps({"workspaces": ["apps/*"], "dependencies": {"better-auth": "1", "nx": "1"}})
        )
        (project / "tsconfig.json").write_text("{}")
        (project / "bun.lock").write_text("")
        result = router.cmd_fingerprint(str(project))
        self.assertTrue(result["has_auth"])
        self.assertTrue(
            {"nx-workspace", "monorepo", "bun", "software-project", "typescript"}.issubset(result["concerns"])
        )

    def test_project_signals_match_whole_paths_and_json_config(self):
        self.assertFalse(router.path_match(["shop.example"], {"cwd": "/tmp/shop.example.backup"}))
        (self.skills / "wrangler.json").write_text('{"d1_databases":[],"r2_buckets":[],"ai":{}}')
        actual = router.cmd_fingerprint(str(self.skills))["concerns"]
        self.assertTrue({"cloudflare-workers", "d1-database", "r2-storage", "workers-ai"} <= set(actual))

    def test_budget_never_splits_dependency_groups(self):
        self.write_rule(name="root", depends_on=["rules/middle"])
        self.write_rule(name="middle", depends_on=["rules/base"])
        self.write_rule(name="other", depends_on=["rules/base"])
        self.write_rule(name="base")
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        conn.execute("UPDATE skills SET tokens = CASE id WHEN 'rules/root' THEN 1 ELSE 2 END")
        choices = [
            ("rules/root", "trigger-match"),
            ("rules/middle", "dependency:rules/root"),
            ("rules/base", "dependency:rules/middle"),
            ("rules/other", "trigger-match"),
        ]
        self.assertEqual(router.apply_budget(choices, conn, 1), [])
        self.assertCountEqual(router.apply_budget(choices, conn, 4), ["rules/other", "rules/base"])
        self.assertCountEqual(router.apply_budget(choices, conn, 7), dict(choices))

    def test_evidence_clock_skew_and_expiry_boundaries(self):
        path = self.write_evidence(generatedAt="2026-12-14T00:05:00Z", expiresAt="2026-12-14T01:00:00Z")
        now = router.time.time()
        with self.assertRaisesRegex(ValueError, "in the future"):
            router.load_routable_evidence(str(path), now=now - 1)
        for instant in (now, now + 3599):
            with self.subTest(instant=instant):
                self.assertEqual(router.load_routable_evidence(str(path), now=instant)["artifactId"], "artifact:test")
        with self.assertRaisesRegex(ValueError, "stale"):
            router.load_routable_evidence(str(path), now=now + 3600)

    def test_correct_digest_does_not_override_schema(self):
        base = json.loads(self.write_evidence().read_text())["evidence"][0]
        many = [f"item{i}" for i in range(129)]
        for override in (
            {"unknown": True},
            {"generatedAt": "2026-01-01X00:00:00Z"},
            {"generatedAt": "2026-01-01T00:00:00+00:60"},
            {"unresolvedQuestions": ["x"] * 1001},
            {"unresolvedQuestions": ["x" * 2001]},
            {"contradictions": [{"id": "x", "summary": "x" * 4001}]},
            {"contradictions": [{"id": "x", "summary": "x", "extra": True}]},
            {"contradictions": [{"id": f"c{i}", "summary": "x"} for i in range(1001)]},
            {"evidence": [dict(base, id=f"e{i}") for i in range(1001)]},
            {"evidence": [dict(base, extra=True)]},
            {"evidence": [dict(base, sourceVersion="v" * 257)]},
            {"evidence": [dict(base, routingTags=many)]},
        ):
            with self.subTest(key=next(iter(override))), self.assertRaises(ValueError):
                router.load_routable_evidence(str(self.write_evidence(**override)))

    def test_fully_qualified_tag_preserves_citation(self):
        self.write_rule()
        item = json.loads(self.write_evidence().read_text())["evidence"][0]
        path = self.write_evidence(evidence=[dict(item, skillIds=[], routingTags=["rules/sample"])])
        result = router.cmd_route("", self.temp.name, evidence_path=str(path), offline=True)
        self.assertEqual(result["selected"][0]["evidence_ids"], ["evidence:billing"])

    def test_route_expands_declared_dependencies(self):
        self.write_rule(name="base", trigger="base only")
        self.write_rule(name="feature", trigger="build feature", depends_on=["rules/base"])
        result = router.cmd_route("build feature", cwd=self.temp.name)
        selected = {item["id"]: item for item in result["selected"]}
        self.assertIn("rules/base", selected)
        self.assertEqual(selected["rules/base"]["reason"], "dependency:rules/feature")
        self.assertEqual(result["dependency_errors"], [])

    def test_route_reports_missing_dependencies(self):
        self.write_rule(name="feature", trigger="build feature", depends_on=["rules/missing"])
        result = router.cmd_route("build feature", cwd=self.temp.name)
        self.assertEqual(result["dependency_errors"][0]["code"], "missing-dependency")

    def test_post_research_route_selects_skill_and_attaches_only_relevant_evidence(self):
        self.write_rule(name="billing-guide", trigger="unrelated trigger")
        self.write_rule(name="other", trigger="other unrelated")
        result = router.cmd_route(
            "investigate the account",
            cwd=self.temp.name,
            evidence_path=str(self.write_evidence()),
            route_pass="post-research",
            expected_tenant="tenant:test",
            expected_environment="environment:test",
            offline=True,
        )
        selected = {item["id"]: item for item in result["selected"]}
        self.assertIn("rules/billing-guide", selected)
        self.assertEqual(selected["rules/billing-guide"]["evidence_ids"], ["evidence:billing"])
        self.assertEqual(selected.get("rules/other", {}).get("evidence_ids", []), [])
        self.assertEqual(result["route_pass"], "post-research")
        self.assertEqual(result["evidence_artifact_id"], "artifact:test")

    def test_post_research_route_rejects_tampered_cross_tenant_and_stale_artifacts(self):
        self.write_rule(name="billing-guide", trigger="unrelated trigger")
        path = self.write_evidence()
        artifact = json.loads(path.read_text())
        artifact["evidence"][0]["confidence"] = 0.1
        path.write_text(json.dumps(artifact))
        with self.assertRaisesRegex(ValueError, "integrity mismatch"):
            router.cmd_route(
                "investigate",
                cwd=self.temp.name,
                evidence_path=str(path),
                route_pass="post-research",
                expected_tenant="tenant:test",
                expected_environment="environment:test",
                offline=True,
            )

        scoped = self.write_evidence()
        with self.assertRaisesRegex(ValueError, "tenant scope mismatch"):
            router.cmd_route(
                "investigate",
                cwd=self.temp.name,
                evidence_path=str(scoped),
                route_pass="post-research",
                expected_tenant="tenant:other",
                expected_environment="environment:test",
                offline=True,
            )

        stale = self.write_evidence(expiresAt="2020-01-01T00:00:00Z")
        with self.assertRaisesRegex(ValueError, "stale"):
            router.cmd_route(
                "investigate",
                cwd=self.temp.name,
                evidence_path=str(stale),
                route_pass="post-research",
                expected_tenant="tenant:test",
                expected_environment="environment:test",
                offline=True,
            )

    def test_post_research_route_rejects_cross_environment_and_future_artifacts(self):
        self.write_rule(name="billing-guide", trigger="unrelated trigger")
        scoped = self.write_evidence()
        with self.assertRaisesRegex(ValueError, "environment scope mismatch"):
            router.cmd_route(
                "investigate",
                cwd=self.temp.name,
                evidence_path=str(scoped),
                route_pass="post-research",
                expected_tenant="tenant:test",
                expected_environment="environment:prod",
                offline=True,
            )
        future = self.write_evidence(generatedAt="2098-01-01T00:00:00Z")
        with self.assertRaisesRegex(ValueError, "generatedAt is in the future"):
            router.cmd_route(
                "investigate",
                cwd=self.temp.name,
                evidence_path=str(future),
                route_pass="post-research",
                expected_tenant="tenant:test",
                expected_environment="environment:test",
                offline=True,
            )

    def test_post_research_route_rejects_invalid_nested_evidence(self):
        self.write_rule(name="billing-guide", trigger="unrelated trigger")
        invalid_cases = [
            ({"citationIds": []}, "citationIds"),
            ({"sourceVersion": ""}, "sourceVersion"),
            ({"researchDate": "2026-02-30"}, "researchDate"),
            ({"confidence": 1.1}, "confidence"),
            ({"contradictionIds": ["contradiction:missing"]}, "unknown contradiction"),
        ]
        for item_override, expected_error in invalid_cases:
            artifact_path = self.write_evidence()
            artifact = json.loads(artifact_path.read_text())
            artifact["evidence"][0].update(item_override)
            canonical = {key: value for key, value in artifact.items() if key != "integrityDigest"}
            artifact["integrityDigest"] = hashlib.sha256(
                json.dumps(canonical, sort_keys=True, separators=(",", ":")).encode()
            ).hexdigest()
            artifact_path.write_text(json.dumps(artifact))
            with self.assertRaisesRegex(ValueError, expected_error):
                router.cmd_route(
                    "investigate",
                    cwd=self.temp.name,
                    evidence_path=str(artifact_path),
                    route_pass="post-research",
                    expected_tenant="tenant:test",
                    expected_environment="environment:test",
                    offline=True,
                )

    def test_post_research_route_rejects_duplicate_ids_and_invalid_budget_state(self):
        self.write_rule(name="billing-guide", trigger="unrelated trigger")
        duplicate = self.write_evidence()
        artifact = json.loads(duplicate.read_text())
        artifact["evidence"].append(dict(artifact["evidence"][0]))
        canonical = {key: value for key, value in artifact.items() if key != "integrityDigest"}
        artifact["integrityDigest"] = hashlib.sha256(
            json.dumps(canonical, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
        duplicate.write_text(json.dumps(artifact))
        with self.assertRaisesRegex(ValueError, "ids contain duplicates"):
            router.cmd_route(
                "investigate",
                cwd=self.temp.name,
                evidence_path=str(duplicate),
                route_pass="post-research",
                expected_tenant="tenant:test",
                expected_environment="environment:test",
                offline=True,
            )
        invalid_budget = self.write_evidence(budgetStatus="unbounded")
        with self.assertRaisesRegex(ValueError, "budgetStatus is invalid"):
            router.cmd_route(
                "investigate",
                cwd=self.temp.name,
                evidence_path=str(invalid_budget),
                route_pass="post-research",
                expected_tenant="tenant:test",
                expected_environment="environment:test",
                offline=True,
            )

    def test_post_research_route_selects_by_routing_tag_without_explicit_skill_id(self):
        self.write_rule(name="billing-guide", trigger="unrelated trigger")
        path = self.write_evidence()
        artifact = json.loads(path.read_text())
        artifact["evidence"][0]["skillIds"] = []
        artifact["evidence"][0]["routingTags"] = ["billing-guide"]
        canonical = {key: value for key, value in artifact.items() if key != "integrityDigest"}
        artifact["integrityDigest"] = hashlib.sha256(
            json.dumps(canonical, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
        path.write_text(json.dumps(artifact))
        result = router.cmd_route(
            "investigate",
            cwd=self.temp.name,
            evidence_path=str(path),
            route_pass="post-research",
            expected_tenant="tenant:test",
            expected_environment="environment:test",
            offline=True,
        )
        selected = {item["id"]: item for item in result["selected"]}
        self.assertEqual(selected["rules/billing-guide"]["evidence_ids"], ["evidence:billing"])

    def test_initial_route_rejects_post_research_pass_without_artifact(self):
        self.write_rule(name="sample", trigger="sample")
        with self.assertRaisesRegex(ValueError, "requires a validated evidence artifact"):
            router.cmd_route("sample", cwd=self.temp.name, route_pass="post-research", offline=True)

    def test_named_skills_follow_prompt_order_before_incidental_triggers(self):
        for name in ("alpha", "zulu"):
            directory = self.skills / "skills" / name
            directory.mkdir(parents=True)
            (directory / "SKILL.md").write_text(f"---\nname: {name}\n---\n" + "x" * 40)
        for n in range(20):
            self.write_rule(name=f"r{n}", trigger="common")
        prompt = "common $zulu then $alpha then $zulu"
        result = router.cmd_route(prompt, self.temp.name, offline=True)
        self.assertEqual(result["shortlist"][:2], ["skills/zulu", "skills/alpha"])
        self.assertEqual([item["id"] for item in result["selected"][:2]], ["skills/zulu", "skills/alpha"])
        with patch.object(router, "DEFAULT_BUDGET_TOKENS", 10):
            limited = router.cmd_route(prompt, self.temp.name, offline=True)
        self.assertEqual(limited["shortlist"], ["skills/zulu"])
        self.assertEqual(limited["total_tokens"], 10)
        self.assertIn("skills/alpha", limited["dropped_for_budget"])

    def test_named_groups_respect_reservations_and_dependencies(self):
        for name in ("global", "reserved", "named", "dep", "other"):
            self.write_rule(name=name, depends_on=["rules/dep"] if name == "named" else None)
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        conn.execute("UPDATE skills SET tokens = 1")
        choices = [
            ("rules/global", "tier-1 always"),
            ("rules/reserved", "trigger-match"),
            ("rules/named", "trigger-match"),
            ("rules/dep", "dependency:rules/named"),
            ("rules/other", "trigger-match"),
        ]

        def fit(budget):
            return router.apply_budget(choices, conn, budget, ("rules/reserved",), ("rules/named",))

        self.assertEqual(fit(3), ["rules/global", "rules/reserved", "rules/other"])
        self.assertEqual(fit(4), ["rules/global", "rules/reserved", "rules/named", "rules/dep"])

    def test_route_reports_deterministic_budget_truncation(self):
        self.write_rule(name="alpha", trigger="shared budget request")
        self.write_rule(name="beta", trigger="shared budget request")
        original_budget = router.DEFAULT_BUDGET_TOKENS
        try:
            router.DEFAULT_BUDGET_TOKENS = 1
            result = router.cmd_route("shared budget request", cwd=self.temp.name, offline=True)
        finally:
            router.DEFAULT_BUDGET_TOKENS = original_budget
        self.assertEqual(result["selected"], [])
        self.assertEqual(sorted(result["dropped_for_budget"]), ["rules/alpha", "rules/beta"])
        self.assertEqual(result["budget"], 1)

    def test_clone_saas_trigger_routes_hydration_without_capturing_bug_fix(self):
        self.write_rule(name="greenfield-saas", trigger="clone Notion")
        clone = router.cmd_route("clone Notion", cwd=self.temp.name)
        fix = router.cmd_route("fix the mega menu title changing on hover", cwd=self.temp.name)
        self.assertIn("rules/greenfield-saas", {item["id"] for item in clone["selected"]})
        self.assertNotIn("rules/greenfield-saas", {item["id"] for item in fix["selected"]})

    def test_engineering_prompts_trigger_canonical_guidance(self):
        repo_root = ROUTER_PATH.parent.parent
        sources = (
            Path("rules/code-style.md"),
            Path("08-deploy-and-runtime-verification/SKILL.md"),
        )
        for source in sources:
            destination = self.skills / source
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes((repo_root / source).read_bytes())

        cases = (
            ("Add a TypeScript runtime schema to this Worker", "rules/code-style"),
            ("Rename a TypeScript symbol across packages", "rules/code-style"),
            ("Write a custom typed ESLint rule with an autofix", "rules/code-style"),
            ("Configure strict typed lint coverage for tooling scripts", "rules/code-style"),
            ("Update the TypeScript project configuration for browser tests", "rules/code-style"),
            ("Review release provenance before publishing", "08-deploy-and-runtime-verification"),
            ("Check the release contract against the deployed Worker", "08-deploy-and-runtime-verification"),
            ("Review a saved OpenTofu plan", "08-deploy-and-runtime-verification"),
        )
        for prompt, skill in cases:
            with self.subTest(prompt=prompt):
                result = router.cmd_route(prompt, cwd=self.temp.name, offline=True)
                selected = {item["id"]: item["reason"] for item in result["selected"]}
                self.assertEqual(selected.get(skill), "trigger-match")

    def test_telemetry_is_prompt_redacted(self):
        self.write_rule(name="feature", trigger="secret prompt")
        telemetry = Path(self.temp.name) / "telemetry.jsonl"
        with patch.dict(os.environ, AGENT_SKILLS_TELEMETRY_PATH=str(telemetry)):
            result = router.cmd_route("secret prompt", cwd=self.temp.name)
        payload = telemetry.read_text()
        self.assertNotIn("secret prompt", payload)
        self.assertEqual(
            json.loads(payload),
            {
                "at": 1797206400,
                "prompt_hash": hashlib.sha256(b"secret prompt").hexdigest(),
                "selected": ["rules/feature"],
                "dropped": result["dropped_for_budget"],
            },
        )

    def test_all_indexed_routing_fields_match_yaml(self):
        import yaml

        root = ROUTER_PATH.parents[1]
        with patch.object(router, "PLUGIN_DIR", root):
            discovered = router.discover_skills()
        portable = [path for path in root.glob("skills/*/SKILL.md") if not path.parent.is_symlink()]
        paths = [*root.glob("*/SKILL.md"), *portable, *(root / "rules").glob("*.md")]
        self.assertEqual({d["path"] for d in discovered}, {str(path.relative_to(root)) for path in paths})
        for entry in discovered:
            text = (root / entry["path"]).read_text()
            if not text.startswith("---\n"):
                self.assertEqual(entry["body"], text)
                continue
            fields = yaml.safe_load(text.split("\n---\n", 1)[0])
            for field in ("triggers", "paths", "dependsOn", "pack", "description", "priority"):
                if field in fields:
                    self.assertEqual(
                        entry["depends_on" if field == "dependsOn" else field], fields[field], (entry["id"], field)
                    )

    def test_nested_keys_cannot_select_a_rule_and_flow_lists_route(self):
        path = self.skills / "rules/flow.md"
        path.write_text(
            "---\npriority: 3\nmetadata:\n  priority: 1\n  paths: ['*']\n"
            "description: >-\n  Use a\n  guide\ntriggers: [refresh button, 'ask, now'] # note\n---\n# Guide"
        )
        entry = router.discover_skills()[0]
        self.assertEqual((entry["priority"], entry["paths"], entry["description"]), (3, [], "Use a guide"))
        result = router.cmd_route("refresh button", cwd=self.temp.name, offline=True)
        self.assertEqual(result["selected"][0]["reason"], "trigger-match")

    def test_portable_failures_preserve_previous_snapshot(self):
        portable = self.skills / "skills"
        folder = portable / "sample"
        folder.mkdir(parents=True)
        entry = folder / "SKILL.md"
        entry.write_text("---\nname: sample\npriority: 1\n---\n# Sample")
        router.cmd_sync_metadata(quiet=True)
        self.assertEqual(router.discover_skills()[0]["id"], "skills/sample")
        self.assertEqual(router.cmd_route("unrelated", self.temp.name, offline=True)["selected"], [])
        for prompt in ("$sample", "skills/sample", "skills/sample/SKILL.md"):
            result = router.cmd_route(prompt, self.temp.name, offline=True)
            self.assertEqual(result["selected"][0]["reason"], "trigger-match")
        for prompt in (
            "$sample-extra",
            "$sample_private",
            "skills/sample/other",
            "$sample/child",
            "skills/sample.json",
            "$sample/SKILL.md.bak",
        ):
            result = router.cmd_route(prompt, self.temp.name, offline=True)
            self.assertFalse(any(row["reason"] == "trigger-match" for row in result["selected"]))
        bad = portable / "bad"
        bad.symlink_to(self.data)
        with self.assertRaises(ValueError):
            router.cmd_sync_metadata(quiet=True)
        bad.unlink()
        entry.unlink()
        with self.assertRaises((ValueError, OSError)):
            router.cmd_sync_metadata(quiet=True)
        entry.symlink_to(self.skills / "other.md")
        with self.assertRaises(ValueError):
            router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        self.assertEqual(conn.execute("SELECT id FROM skills").fetchall(), [("skills/sample",)])
        conn.close()

    def test_portable_metadata_cannot_claim_another_name(self):
        folder = self.skills / "skills" / "sample"
        folder.mkdir(parents=True)
        entry = folder / "SKILL.md"
        entry.write_text("---\nname: unrelated\n---\n# Example")
        with self.assertRaisesRegex(ValueError, "sample"):
            router.discover_skills()

    def test_all_public_skills_route_explicitly_without_alias_copies(self):
        root = ROUTER_PATH.parents[1]
        public = sorted(path.parent for path in (root / "skills").glob("*/SKILL.md") if not path.parent.is_symlink())
        self.assertTrue(public)
        with patch.object(router, "PLUGIN_DIR", root), patch.object(router, "PACKS_DIR", root / "_packs"):
            for folder in public:
                with self.subTest(skill=folder.name):
                    result = router.cmd_route("Use $" + folder.name, self.temp.name, offline=True)
                    sid = "skills/" + folder.name
                    self.assertIn(sid, result["shortlist"])
                    reasons = [row["reason"] for row in result["selected"] if row["id"] == sid]
                    self.assertEqual(reasons, ["trigger-match"])

    def test_cosine_requires_the_same_dimensions(self):
        with self.assertRaises(ValueError):
            router.cosine([1.0], [1.0, 0.0])
        self.assertAlmostEqual(router.cosine([3.0, 4.0], [3.0, 4.0]), 1.0)
        self.assertEqual(router.cosine([0.0], [1.0]), 0.0)

    def test_unavailable_catalog_cannot_prune_the_last_snapshot(self):
        self.write_rule()
        router.cmd_sync_metadata(quiet=True)
        with patch.object(router, "PLUGIN_DIR", self.skills / "absent"), self.assertRaises(OSError):
            router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        self.assertEqual(conn.execute("SELECT id FROM skills").fetchall(), [("rules/sample",)])
        conn.close()

    def test_invalid_routing_metadata_cannot_replace_index(self):
        self.write_rule()
        router.cmd_sync_metadata(quiet=True)
        path = self.skills / "rules/sample.md"
        for header in (
            "triggers: [false]",
            "paths: null",
            "pack: [bad]",
            "description: []",
            "triggers: ['']",
            "dependsOn: foo",
            "priority: 1\npriority: 2",
        ):
            path.write_text("---\n" + header + "\n---\n# Corrupt")
            with self.assertRaisesRegex(ValueError, "sample.md"):
                router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        self.assertEqual(conn.execute("SELECT description FROM skills").fetchone(), ("sample",))
        conn.close()

    def test_index_tracks_actual_vector_inputs_and_prunes_even_on_cache_hits(self):
        self.write_rule(name="second")
        path = self.skills / "rules/first.md"

        def write(description, trigger, suffix):
            path.write_text(f"---\ndescription: {description}\ntriggers: ['{trigger}']\n---\n" + "a" * 4100 + suffix)

        write("One", "old", "x")
        with (
            patch.object(router, "get_secret", return_value="fake"),
            patch.object(router, "embed_text", return_value=[0.1] * router.EMBED_DIM) as embed,
        ):
            router.cmd_rebuild_index()
            self.assertEqual(embed.call_count, 2)
            (self.skills / "rules/second.md").unlink()
            write("One", "new", "y")
            router.cmd_rebuild_index()
            self.assertEqual(embed.call_count, 2)
            conn = self.open_db()
            self.assertEqual(conn.execute("SELECT id FROM skills").fetchall(), [("rules/first",)])
            self.assertEqual(router.match_triggers("new", conn), ["rules/first"])
            write("Two", "new", "y")
            router.cmd_sync_metadata(quiet=True)
            self.assertIsNone(conn.execute("SELECT embedding FROM skills").fetchone()[0])
            router.cmd_rebuild_index()
            self.assertEqual(embed.call_count, 3)
            self.assertEqual(len(embed.call_args.args[0]), 4000)
            with patch.object(router, "CF_EMBED_MODEL", "changed"):
                router.cmd_sync_metadata(quiet=True)
                self.assertIsNone(conn.execute("SELECT embedding FROM skills").fetchone()[0])
            conn.close()

    def test_rebuild_discards_results_if_source_changes_during_generation(self):
        self.write_rule()
        router.cmd_sync_metadata(quiet=True)

        def change_source(*args):
            self.write_rule(trigger="changed in flight")
            return [0.1] * router.EMBED_DIM

        with (
            patch.object(router, "get_secret", return_value="fake"),
            patch.object(router, "embed_text", side_effect=change_source),
            self.assertRaisesRegex(RuntimeError, "Source changed"),
        ):
            router.cmd_rebuild_index()
        conn = self.open_db()
        self.assertEqual(conn.execute("SELECT body_hash,embedding FROM skills").fetchone(), ("", None))
        self.assertIsNone(conn.execute("SELECT value FROM meta WHERE key='last_rebuild'").fetchone())
        conn.close()

    def test_rebuild_rolls_back_database_write_errors(self):
        self.write_rule("a")
        self.write_rule("b")
        router.cmd_sync_metadata(quiet=True)
        conn = self.open_db()
        conn.execute(
            "CREATE TRIGGER reject_b BEFORE UPDATE ON skills WHEN OLD.id='rules/b' "
            "BEGIN SELECT RAISE(ABORT, 'fixture failure'); END"
        )
        conn.close()
        with (
            patch.object(router, "get_secret", return_value="fake"),
            patch.object(router, "embed_text", return_value=[0.1] * router.EMBED_DIM),
            self.assertRaises(sqlite3.IntegrityError),
        ):
            router.cmd_rebuild_index()
        conn = self.open_db()
        self.assertEqual(conn.execute("SELECT COUNT(embedding) FROM skills").fetchone(), (0,))
        conn.close()

    def test_profile_and_explicit_budget_selection(self):
        with patch.dict(router.os.environ, {"ANTHROPIC_MODEL": "deepseek", "EMDASH_ROUTER_BUDGET": ""}):
            self.assertEqual(router._default_budget(), 54000)
            router.os.environ["EMDASH_ROUTER_BUDGET"] = "35000"
            self.assertEqual(router._default_budget(), 35000)

    def test_invalid_vectors_never_commit_or_displace_lexical_results(self):
        self.write_rule()
        router.cmd_sync_metadata(quiet=True)
        with patch.object(router, "get_secret", return_value="fake"), patch.object(router, "EMBED_DIM", 2):
            for vector in ([1], [True, 1], [float("nan"), 2], [0, 0], None):
                with patch.object(router, "embed_text", return_value=vector), self.assertRaises(SystemExit):
                    router.cmd_rebuild_index()
            conn = self.open_db()
            self.assertIsNone(conn.execute("SELECT embedding FROM skills").fetchone()[0])
            conn.execute("UPDATE skills SET embedding='[1]'")
            conn.commit()
            with (
                patch.dict(os.environ, AGENT_SKILLS_DISABLE_EMBEDDINGS="0"),
                patch.object(router, "embed_text", return_value=[1, 1]) as embed,
            ):
                self.assertEqual(router.embedding_topk("sample", conn), [])
                embed.assert_called_once_with("sample", "fake")
                self.assertEqual(router.lexical_topk("sample", conn)[0][0], "rules/sample")
                conn.execute("UPDATE skills SET embedding='[1,1]'")
                ranked = router.embedding_topk("sample", conn)
                self.assertEqual([item[0] for item in ranked], ["rules/sample"])
                self.assertAlmostEqual(ranked[0][1], 1.0)
            conn.close()

    @patch.object(router, "EMBED_DIM", 2)
    def test_rebuild_index_is_atomic_when_any_embedding_fails(self):
        self.write_rule(name="first", trigger="first")
        self.write_rule(name="second", trigger="second")
        router.cmd_sync_metadata(quiet=True)
        original_secret, original_embed = router.get_secret, router.embed_text
        router.get_secret = lambda _key: "test-key"

        def failing_embed(text, _api_key=None):
            if "second" in text:
                raise RuntimeError("controlled failure")
            return [0.1, 0.2]

        router.embed_text = failing_embed
        try:
            with self.assertRaises(SystemExit):
                router.cmd_rebuild_index()
            conn = self.open_db()
            rows = conn.execute("SELECT body_hash, embedding FROM skills ORDER BY id").fetchall()
            last_rebuild = conn.execute("SELECT value FROM meta WHERE key='last_rebuild'").fetchone()
            conn.close()
            self.assertEqual(rows, [("", None), ("", None)])
            self.assertIsNone(last_rebuild)
        finally:
            router.get_secret, router.embed_text = original_secret, original_embed

    @patch.object(router, "EMBED_DIM", 2)
    def test_rebuild_index_promotes_complete_embedding_set(self):
        self.write_rule(name="first", trigger="first")
        router.cmd_sync_metadata(quiet=True)
        original_secret, original_embed = router.get_secret, router.embed_text
        router.get_secret = lambda _key: "test-key"
        router.embed_text = lambda _text, _api_key=None: [0.1, 0.2]
        try:
            router.cmd_rebuild_index()
            conn = self.open_db()
            row = conn.execute("SELECT body_hash, embedding FROM skills WHERE id='rules/first'").fetchone()
            last_rebuild = conn.execute("SELECT value FROM meta WHERE key='last_rebuild'").fetchone()
            conn.close()
            self.assertTrue(row[0])
            self.assertEqual(json.loads(row[1]), [0.1, 0.2])
            self.assertIsNotNone(last_rebuild)
        finally:
            router.get_secret, router.embed_text = original_secret, original_embed

    def test_invalid_cli_flags_cannot_trigger_rebuild_or_session_updates(self):
        cases = {
            "rebuild-index": [("--offline",)],
            "sync-metadata": [("--unexpected",)],
            "track": [("slug", "--cwd"), ("slug", "--cwd", ""), ("slug", "--other", "value"), ("--cwd",)],
            "route": [("topic", "--offline", "--offline")],
        }
        for command, variants in cases.items():
            with patch.object(router, "cmd_" + command.replace("-", "_")) as action:
                for args in variants:
                    with self.subTest(command=command, args=args), self.assertRaises(ValueError):
                        router.main(["router", command, *args])
                action.assert_not_called()


if __name__ == "__main__":
    unittest.main()
