import asyncio
import fcntl
import json
import os
import runpy
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

BIN = Path(__file__).resolve().parents[2] / "bin"
SERVER = os.environ.get("CONTEXT_CANARY_SERVER")
WEB_URL = os.environ.get("CONTEXT_CANARY_WEB_URL")


class ContextEvidenceTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="context-evidence-test-")
        self.addCleanup(temporary.cleanup)
        self.workspace = Path(temporary.name).resolve()

    def test_unavailable_context_reports_bounded_tail_and_original_exit(self):
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                self.workspace / "unavailable.mjs",
                "--query",
                "lastmarker",
                "--query",
                "startmarker",
                "--run",
                sys.executable,
                "-c",
                'print("startmarker" + "x" * 9000 + "lastmarker"); raise SystemExit(7)',
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(result.returncode, 7, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["route"], "bounded_read")
        self.assertIn("lastmarker", report["excerpt"])
        self.assertNotIn("startmarker", report["excerpt"])
        self.assertLessEqual(len(report["excerpt"]), 4096)

        event = json.loads((self.workspace / ".ruflo" / "fallbacks.jsonl").read_text())
        self.assertIn(event["banner"], result.stderr.decode().splitlines())
        self.assertEqual(report["fallbackBanner"], event["banner"])
        self.assertTrue(any(item["kind"] == "output_limit" for item in report["notices"]))
        self.assertIn(b"[output_limit]", result.stderr)

    def write_child_probe(self):
        # Self-expire even if the cleanup under test regresses.
        (self.workspace / "probe.py").write_text(
            "import fcntl, pathlib, time\n"
            'with open("child.lock", "w") as lock:\n'
            "    fcntl.flock(lock, fcntl.LOCK_EX)\n"
            '    pathlib.Path("child.ready").touch()\n'
            "    time.sleep(10)\n"
        )

    def assert_child_stopped(self):
        self.assertTrue((self.workspace / "child.ready").is_file(), "child never acquired its lock")
        deadline = time.monotonic() + 1
        with (self.workspace / "child.lock").open("r+") as lock:
            while True:
                try:
                    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                    return
                except BlockingIOError:
                    if time.monotonic() >= deadline:
                        self.fail("child still holds its lock after timeout")
                    time.sleep(0.01)

    def test_command_timeout_kills_child_and_removes_private_state(self):
        state_root = self.workspace / "private-temp"
        state_root.mkdir()
        self.write_child_probe()
        parent_program = 'import subprocess, sys, time; subprocess.Popen([sys.executable, "probe.py"]); time.sleep(30)'
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                self.workspace / "unavailable.mjs",
                "--query",
                "timeout",
                "--timeout",
                "1",
                "--run",
                sys.executable,
                "-c",
                parent_program,
            ],
            env={**os.environ, "TMPDIR": str(state_root)},
            capture_output=True,
            timeout=15,
        )
        self.assertEqual(result.returncode, 124, result.stderr)
        report = json.loads(result.stdout)
        self.assertTrue(report["timedOut"])
        self.assertEqual(report["notices"][0]["kind"], "command_timeout")
        self.assertIn(b"[command_timeout] Command exceeded its 1-second timeout.", result.stderr)
        self.assertIn("1-second timeout", report["excerpt"])
        self.assert_child_stopped()
        self.assertEqual(list(state_root.iterdir()), [])

    def test_file_scope_rejects_symlink_outside_workspace(self):
        workspace = self.workspace / "repo"
        workspace.mkdir()
        outside = self.workspace / "outside.log"
        outside.write_text("outside scope")
        (workspace / "linked.log").symlink_to(outside)
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                workspace,
                "--query",
                "outside",
                "--file",
                "linked.log",
            ],
            capture_output=True,
            timeout=10,
        )
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertFalse(result.stdout)
        self.assertIn(b"inside the workspace", result.stderr)

    def test_research_url_blocks_private_and_credentialed_inputs(self):
        for url in (
            "",
            "http://example.org",
            "https://127.0.0.1",
            "https://user:secret@example.org",
            "https://service.local",
            "https://[::1]",
        ):
            with self.subTest(url=url):
                result = subprocess.run(
                    [
                        sys.executable,
                        BIN / "context-evidence.py",
                        "--workspace",
                        self.workspace,
                        "--url",
                        url,
                    ],
                    capture_output=True,
                    timeout=10,
                )
                self.assertEqual(result.returncode, 2, result.stderr)
                self.assertFalse(result.stdout)

    def test_research_fallback_only_uses_explicitly_captured_copy(self):
        url = "https://example.org/research"
        capture = self.workspace / "captured.txt"
        capture.write_text("unrelated text\n" * 800 + "captured marker\n")
        command = [
            sys.executable,
            BIN / "context-evidence.py",
            "--workspace",
            self.workspace,
            "--server",
            self.workspace / "unavailable.mjs",
            "--url",
            url,
            "--query",
            "captured marker",
        ]
        unavailable = subprocess.run(command, capture_output=True, timeout=20)
        self.assertEqual(unavailable.returncode, 1, unavailable.stderr)
        self.assertEqual(json.loads(unavailable.stdout)["route"], "unavailable")
        self.assertFalse((self.workspace / ".ruflo").exists())
        result = subprocess.run([*command, "--captured-file", capture.name], capture_output=True, timeout=20)
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(
            (report["sourceUrl"], report["sourceKind"], report["route"]), (url, "captured_file", "bounded_read")
        )
        self.assertIn("captured marker", report["excerpt"])
        self.assertLessEqual(len(report["excerpt"]), 4096)
        event = json.loads((self.workspace / ".ruflo" / "fallbacks.jsonl").read_text())
        self.assertEqual(event["banner"], report["fallbackBanner"])
        self.assertIn(event["banner"], result.stderr.decode().splitlines())

    @unittest.skipUnless(SERVER and WEB_URL, "requires the pinned runtime and approved RFC 9110 URL")
    def test_native_research_returns_bounded_source_linked_evidence(self):
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                SERVER,
                "--url",
                WEB_URL,
                "--query",
                "Idempotent Methods",
                "--query",
                "Conditional Requests",
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["sourceUrl"], WEB_URL)
        self.assertEqual(report["route"], "context_mode", result.stderr)
        self.assertEqual([hit["query"] for hit in report["matches"]], ["Idempotent Methods", "Conditional Requests"])
        self.assertTrue(all(hit["excerpt"].lower().count(hit["query"].lower()) > 1 for hit in report["matches"]))
        self.assertLessEqual(sum(len(json.dumps(hit["excerpt"])) - 2 for hit in report["matches"]), 4096)

    def test_conflicting_context_frames(self):
        search = runpy.run_path(str(BIN / "workflow_context.py"))["index_and_search"]
        server = self.workspace / "fixture.mjs"
        state = self.workspace / "state"
        for extra in (
            '"isError":true,"isError":false',
            r'"isError":true,"is\u0045rror":false',
            '"value":NaN',
            '"value":1e999',
            '"value":' + "[" * 2000 + "0" + "]" * 2000,
        ):
            with self.subTest(extra=extra[:35]):
                server.write_text(
                    'import {createInterface} from "node:readline";\n'
                    "for await (const line of createInterface({input: process.stdin})) {\n"
                    "const {id}=JSON.parse(line); if (!id) continue;\n"
                    'const result = id===1 ? {protocolVersion:"2025-03-26", capabilities:{tools:{}}} : {content:[]};\n'
                    "if(id===3) console.log("
                    + json.dumps(
                        '{"jsonrpc":"2.0","id":3,"result":{' + extra + ',"content":[{"type":"text","text":"wrong"}]}}'
                    )
                    + '); else console.log(JSON.stringify({jsonrpc:"2.0",id,result}));\n}\n'
                )
                with self.assertRaises(ValueError):
                    asyncio.run(
                        asyncio.wait_for(search(server, self.workspace, state, "sample", "input", ["input"]), 5)
                    )
                self.assertEqual(list(state.iterdir()), [])

    def test_context_deadline_kills_unresponsive_server_group(self):
        index_and_search = runpy.run_path(str(BIN / "workflow_context.py"))["index_and_search"]
        server = self.workspace / "unresponsive.mjs"
        self.write_child_probe()
        server.write_text(
            'import {spawn} from "node:child_process";\n'
            f'spawn({json.dumps(sys.executable)}, ["probe.py"]);\n'
            "setInterval(() => {}, 1000);\n"
        )
        with self.assertRaises(asyncio.TimeoutError):
            asyncio.run(
                asyncio.wait_for(
                    index_and_search(
                        server,
                        self.workspace,
                        self.workspace / "index",
                        "fixture",
                        "sample",
                        ["sample"],
                    ),
                    1,
                )
            )
        self.assert_child_stopped()
        self.assertEqual(list((self.workspace / "index").iterdir()), [])

    @unittest.skipUnless(SERVER, "requires the pinned Context Mode server")
    def test_reusing_state_parent_cannot_reuse_a_previous_index(self):
        index_and_search = runpy.run_path(str(BIN / "workflow_context.py"))["index_and_search"]
        state = self.workspace / "index-parent"
        log = self.workspace / "same-name.log"

        async def search():
            return await index_and_search(
                Path(SERVER), self.workspace, state, log.name, None, ["sharedmarker"], file_path=Path(log.name)
            )

        log.write_text("sharedmarker prioronlyvalue\n")
        [earlier] = asyncio.run(asyncio.wait_for(search(), 20))
        self.assertIn("sharedmarker prioronlyvalue", earlier)
        self.assertEqual(list(state.iterdir()), [])

        log.write_text("sharedmarker currentonlyvalue\n")
        [current] = asyncio.run(asyncio.wait_for(search(), 20))
        self.assertIn("sharedmarker currentonlyvalue", current)
        self.assertNotIn("prioronlyvalue", current)
        self.assertEqual(list(state.iterdir()), [])

    def test_shared_session_directory_is_rejected_before_launch(self):
        index_and_search = runpy.run_path(str(BIN / "workflow_context.py"))["index_and_search"]
        state = self.workspace / "shared-index"
        state.mkdir(mode=0o755)
        state.chmod(0o755)
        with self.assertRaisesRegex(ValueError, "private, caller-owned directory"):
            asyncio.run(
                index_and_search(
                    self.workspace / "not-launched.mjs", self.workspace, state, "fixture", "sample", ["sample"]
                )
            )

    def test_context_deadline_surfaces_specific_fallback_and_receipt(self):
        server = self.workspace / "unresponsive.mjs"
        server.write_text("setInterval(() => {}, 1000);\n")
        log = self.workspace / "small.log"
        log.write_text("sample evidence\n")
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                server,
                "--index-timeout",
                "1",
                "--query",
                "sample",
                "--file",
                log.name,
            ],
            capture_output=True,
            timeout=15,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        notice = "Context Mode evidence query exceeded its 1-second deadline"
        banner = f"[FALLBACK: context_mode -> bounded_read | {notice}]"
        self.assertEqual(report["fallbackBanner"], banner)
        self.assertEqual(report["notices"], [{"kind": "context_timeout", "message": notice}])
        self.assertIn(banner, result.stderr.decode().splitlines())
        event = json.loads((self.workspace / ".ruflo" / "fallbacks.jsonl").read_text())
        self.assertEqual(event["banner"], banner)

    @unittest.skipUnless(SERVER, "requires the pinned Context Mode server")
    def test_native_artifact_and_graph_runner_return_compact_evidence(self):
        payload = "contextstartmarker\n" + "routine log entry\n" * 1100 + "contextfailuremarker\n"
        (self.workspace / "build.log").write_text(payload)
        direct = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                SERVER,
                "--query",
                "contextfailuremarker",
                "--query",
                "contextstartmarker",
                "--query",
                "contextfailuremarker",
                "--file",
                "build.log",
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(direct.returncode, 0, direct.stderr)
        evidence = json.loads(direct.stdout)
        self.assertEqual(evidence["route"], "context_mode", direct.stderr)
        matches = evidence["matches"]
        self.assertEqual([match["query"] for match in matches], ["contextfailuremarker", "contextstartmarker"])
        for match in matches:
            self.assertIn(match["query"], match["excerpt"])
            self.assertLessEqual(len(match["excerpt"]), 2048)

        def git(*args):
            return subprocess.check_output(["git", *args], cwd=self.workspace)

        git("init", "-q")
        (self.workspace / "noisy.test.mjs").write_text(
            'import test from "node:test";\n'
            'test("fixture", () => { console.log("routine test line\\n".repeat(800));'
            ' console.log("contextfailuremarker"); });\n'
        )
        (self.workspace / "package.json").write_text(json.dumps({"scripts": {"verify": "node --test"}}))
        git("add", ".")
        git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture")
        plan = {
            "testPlan": {
                "worktree": {"commit": git("rev-parse", "HEAD").decode().strip(), "worktreeRoot": str(self.workspace)},
                "directTests": ["noisy.test.mjs"],
            }
        }
        run = subprocess.run(
            [
                sys.executable,
                BIN / "context-graph-test-run.py",
                "--workspace",
                self.workspace,
                "--context-mode-server",
                SERVER,
                "--broader-script",
                "verify",
                "--log-query",
                "contextfailuremarker",
            ],
            input=json.dumps(plan).encode(),
            capture_output=True,
            timeout=60,
        )
        self.assertEqual(run.returncode, 0, run.stderr)
        receipt = json.loads(run.stdout)
        self.addCleanup(shutil.rmtree, receipt["logs"])
        self.assertEqual(receipt["statuses"], {"targeted": 0})
        log = receipt["evidence"]["targeted"]
        self.assertEqual(log["route"], "context_mode", run.stderr)
        self.assertIn("contextfailuremarker", log["excerpt"])
        self.assertGreater(log["bytes"], 4096)

    @unittest.skipUnless(SERVER, "requires the pinned Context Mode server")
    def test_noisy_search_cannot_consume_later_query_budgets(self):
        payload = (
            'routineflood "quoted" \\ café ⚡\n' * 1900
            + "specificmarker anchored detail\nnextmarker second detail\nlastmarker final detail\n"
        )
        (self.workspace / "noisy.log").write_text(payload)
        queries = ["routineflood", "specificmarker", "nextmarker", "lastmarker"]
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                SERVER,
                "--file",
                "noisy.log",
                *(part for query in queries for part in ("--query", query)),
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["route"], "context_mode", result.stderr)
        matches = report["matches"]
        self.assertEqual([match["query"] for match in matches], queries)
        self.assertTrue(matches[0]["excerptLimited"])
        self.assertIn(b"[output_limit]", result.stderr)
        self.assertEqual(report["notices"][0]["kind"], "output_limit")
        sizes = [len(json.dumps(match["excerpt"])) - 2 for match in matches]
        self.assertTrue(all(size <= 1024 for size in sizes))
        self.assertLessEqual(sum(sizes), 4096)
        details = ("anchored detail", "second detail", "final detail")
        for match, expected in zip(matches[1:], details, strict=True):
            self.assertIn(f"{match['query']} {expected}", match["excerpt"])

    @unittest.skipUnless(SERVER, "requires the pinned Context Mode server")
    def test_dependency_chatter_is_summarized_and_errors_remain_searchable(self):
        log = self.workspace / "dependencies.log"
        payload = (
            "npm warn deprecated package@1.0: vendorchattermarker\n" * 400
            + "Progress: resolved 48, reused 32, downloaded 0, added 7\n" * 100
            + "    at run (/project/node_modules/vendor/index.js:30:4)\n" * 60
            + "npm error ERESOLVE workspacefailuremarker dependency tree conflict\n"
        )
        log.write_text(payload)
        command = [
            sys.executable,
            BIN / "context-evidence.py",
            "--workspace",
            self.workspace,
            "--server",
            SERVER,
            "--file",
            log.name,
        ]
        result = subprocess.run([*command, "--query", "workspacefailuremarker"], capture_output=True, timeout=45)
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["route"], "context_mode", result.stderr)
        self.assertIn("workspacefailuremarker dependency tree conflict", report["excerpt"])
        self.assertNotIn("vendorchattermarker", report["excerpt"])
        self.assertEqual(
            report["dependencyNoise"]["byKind"],
            {
                "deprecations": 400,
                "packageProgress": 100,
                "vendorFrames": 60,
            },
        )
        self.assertEqual(report["dependencyNoise"]["lines"], 560)
        self.assertEqual(report["bytes"], len(payload.encode()))

        expanded = subprocess.run(
            [*command, "--include-vendor", "--query", "vendorchattermarker"], capture_output=True, timeout=45
        )
        self.assertEqual(expanded.returncode, 0, expanded.stderr)
        detail = json.loads(expanded.stdout)
        self.assertEqual(detail["route"], "context_mode", expanded.stderr)
        self.assertIn("package@1.0: vendorchattermarker", detail["excerpt"])
        self.assertNotIn("dependencyNoise", detail)

    def test_vendor_only_log_keeps_summary_when_no_search_is_needed(self):
        (self.workspace / "dependency.log").write_text("Requirement already satisfied: fixture\n" * 120)
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                self.workspace / "unavailable.mjs",
                "--file",
                "dependency.log",
            ],
            capture_output=True,
            timeout=30,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["route"], "dependency_summary")
        self.assertEqual(report["dependencyNoise"]["byKind"], {"packageCache": 120})
        self.assertNotIn("excerpt", report)

    @unittest.skipUnless(SERVER, "requires the pinned Context Mode server")
    def test_real_assertion_location_and_first_diff_hunk(self):
        workspace = self.workspace
        test = workspace / "failure.test.mjs"
        test.write_text(
            'import test from "node:test";\nimport assert from "node:assert/strict";\n'
            'test("first failure", () => { console.log("routine line\\n".repeat(900)); '
            'assert.equal(7, 9, "fixture mismatch"); });\n'
            'test("second failure", () => { assert.equal(2, 3, "other mismatch"); });\n'
        )
        failed = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                workspace,
                "--server",
                SERVER,
                "--query",
                "fixture mismatch",
                "--run",
                "node",
                "--test",
                "--test-reporter=tap",
                test.name,
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(failed.returncode, 1, failed.stderr)
        report = json.loads(failed.stdout)
        diagnostic = report["diagnostic"]
        self.assertEqual(diagnostic["test"], "first failure")
        self.assertEqual(diagnostic["message"], "fixture mismatch")
        self.assertEqual(diagnostic["path"], test.name)
        self.assertEqual(diagnostic["line"], 3)
        self.assertEqual((diagnostic["actual"], diagnostic["expected"]), ("7", "9"))
        self.assertLessEqual(len(report["excerpt"]), 4096)

        python = workspace / "failure.py"
        python.write_text('def inner():\n    raise ValueError("python failure marker")\n\ninner()\n')
        traceback = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                workspace,
                "--server",
                SERVER,
                "--query",
                "python failure marker",
                "--run",
                sys.executable,
                python.name,
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(traceback.returncode, 1, traceback.stderr)
        self.assertEqual(
            json.loads(traceback.stdout)["diagnostic"],
            {
                "kind": "failure",
                "message": "python failure marker",
                "path": "failure.py",
                "line": 2,
            },
        )

        diff = workspace / "candidate.diff"
        diff.write_text(
            "diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -4,1 +4,1 @@\n-old\n+new\n"
            "diff --git a/b.ts b/b.ts\n--- a/b.ts\n+++ b/b.ts\n@@ -8,1 +8,1 @@\n-before\n+after\n"
        )
        inspected = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                workspace,
                "--server",
                SERVER,
                "--query",
                "new",
                "--file",
                diff.name,
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(inspected.returncode, 0, inspected.stderr)
        summary = json.loads(inspected.stdout)
        self.assertEqual(summary["diagnostic"], {"kind": "diff", "path": "a.ts", "line": 4})
        self.assertEqual(summary["route"], "diff_summary")
        self.assertNotIn("excerpt", summary)
        expanded = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                workspace,
                "--server",
                SERVER,
                "--query",
                "new",
                "--expand-diff",
                "--file",
                diff.name,
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(expanded.returncode, 0, expanded.stderr)
        expanded_report = json.loads(expanded.stdout)
        self.assertEqual(expanded_report["diffSummary"], summary["diffSummary"])
        self.assertEqual(expanded_report["route"], "context_mode", expanded.stderr)
        self.assertIn("+new", expanded_report["excerpt"])

    def test_git_diff_summary_caps_rows_and_counts_binary_and_renamed_files(self):
        def git(*args):
            return subprocess.check_output(["git", *args], cwd=self.workspace)

        git("init", "-q")
        (self.workspace / "a old.txt").write_text("renamed\n")
        (self.workspace / "b deleted.txt").write_text("one\ntwo\n")
        git("add", ".")
        git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture")
        git("mv", "a old.txt", "a new.txt")
        (self.workspace / "b deleted.txt").unlink()
        (self.workspace / "c binary.dat").write_bytes(b"\x00binary")
        for index in range(14):
            (self.workspace / f"module{index:02}.ts").write_text("export const value = 1;\n")
        git("add", "-A")
        patch = self.workspace / "candidate.diff"
        patch.write_bytes(git("diff", "--cached", "--binary", "HEAD"))
        result = subprocess.run(
            [
                sys.executable,
                BIN / "context-evidence.py",
                "--workspace",
                self.workspace,
                "--server",
                self.workspace / "missing.mjs",
                "--file",
                patch.name,
            ],
            capture_output=True,
            timeout=45,
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["route"], "diff_summary")
        self.assertIn(b"[output_limit] The diff preview omits 5 file row(s)", result.stderr)
        self.assertEqual(report["notices"][0]["kind"], "output_limit")
        self.assertNotIn("excerpt", report)
        summary = report["diffSummary"]
        self.assertEqual((summary["fileCount"], summary["hunks"], summary["filesOmitted"]), (17, 15, 5))
        self.assertEqual((summary["added"], summary["deleted"], summary["binaryFiles"]), (14, 2, 1))
        self.assertEqual(summary["files"][0], {"path": "a new.txt", "binary": False, "added": 0, "deleted": 0})
        self.assertEqual(summary["files"][2], {"path": "c binary.dat", "binary": True, "added": None, "deleted": None})
