import asyncio
import json
import os
import runpy
import subprocess
import sys
import tempfile
import unittest
from collections import Counter
from pathlib import Path
from unittest.mock import AsyncMock, patch

SCRIPT = Path(__file__).resolve().parents[2] / "bin" / "serena-task-rename.py"
with patch.object(sys, "path", [str(SCRIPT.parent), *sys.path]):
    ADAPTER = runpy.run_path(str(SCRIPT))


class SerenaTaskRename(unittest.TestCase):
    def setUp(self):
        isolated = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
        isolated.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
        self.enterContext(patch.dict(os.environ, isolated, clear=True))
        workspace = tempfile.TemporaryDirectory(prefix="serena-fixture-")
        self.addCleanup(workspace.cleanup)
        self.root = Path(workspace.name).resolve()
        (self.root / "module.py").write_text("def old_name():\n    return 1\n")
        (self.root / "client.py").write_text("from module import old_name\n\nassert old_name() == 1\n")
        (self.root / "invariants.md").write_text("# Project invariants\n")
        (self.root / ".gitignore").write_text(".ruflo/fallbacks.jsonl\n")
        self.git("init", "-q")
        self.git("add", ".")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture")
        self.command = [
            sys.executable,
            str(SCRIPT),
            "--workspace",
            str(self.root),
            "--base",
            self.git("rev-parse", "HEAD").decode().strip(),
            "--path",
            "module.py",
            "--symbol",
            "old_name",
            "--new-name",
            "new_name",
            "--owned-path",
            "module.py",
        ]

    def git(self, *args, **kwargs):
        return subprocess.check_output(["git", *args], cwd=self.root, **kwargs)

    def test_runtime_failure_publishes_fallback_without_patch(self):
        result = subprocess.run(
            [*self.command, "--uvx", str(self.root / "missing-uvx"), "--check", sys.executable, "client.py"],
            capture_output=True,
            timeout=150,
        )
        self.assertEqual(result.returncode, 75, result.stderr)
        self.assertFalse(result.stdout)
        banner = "[FALLBACK: serena -> codebase_memory_or_rg | Serena could not complete the task-scoped symbol rename]"
        self.assertEqual(result.stderr.decode().strip(), banner)
        event = json.loads((self.root / ".ruflo" / "fallbacks.jsonl").read_text())
        self.assertEqual(event["banner"], banner)
        self.assertEqual(event["file"], "module.py")
        self.assertEqual(event["language"], "auto (.py)")
        self.assertFalse(self.git("status", "--porcelain"))

    def test_incomplete_index_rejects_successful_native_reply(self):
        (self.root / "module.ts").write_text("export function old_name() { return 1; }\n")
        self.git("add", "module.ts")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "typescript file")
        worker = self.root / "fake-serena"
        worker.write_text("""#!/usr/bin/env python3
import json, sys
for line in sys.stdin:
    request = json.loads(line)
    if request.get('id') is not None:
        if request['method'] == 'tools/call':
            print('WARNING typescript_language_server:_log_cross_file_indexing_wait_outcome: TypeScript cross-file indexing did not complete within 30s; proceeding', file=sys.stderr, flush=True)
        result = {'isError': False, 'content': []}
        if request['method'] == 'initialize':
            result = {'protocolVersion': '2025-03-26', 'capabilities': {'tools': {}}}
        print(json.dumps({'jsonrpc': '2.0', 'id': request['id'], 'result': result}), flush=True)
""")
        worker.chmod(0o700)
        command = [
            sys.executable,
            str(SCRIPT),
            "--workspace",
            str(self.root),
            "--base",
            self.git("rev-parse", "HEAD").decode().strip(),
            "--path",
            "module.ts",
            "--owned-path",
            "module.ts",
            "--symbol",
            "old_name",
            "--new-name",
            "new_name",
            "--uvx",
            str(worker),
            "--language-server",
            "typescript",
            "--check",
            sys.executable,
            "-c",
            "raise SystemExit(5)",
        ]
        result = subprocess.run(command, capture_output=True, timeout=30)
        self.assertEqual(result.returncode, 75, result.stderr)
        self.assertFalse(result.stdout)
        event = json.loads((self.root / ".ruflo" / "fallbacks.jsonl").read_text())
        self.assertIn("TypeScript indexing did not complete", event["reason"])
        self.assertEqual(event["file"], "module.ts")
        self.assertEqual(event["language"], "typescript")
        self.assertEqual(event["banner"], result.stderr.decode().strip())

    @unittest.skipUnless(os.environ.get("SERENA_CANARY_UVX"), "requires pinned Serena in the uvx cache")
    def test_native_unsupported_file_reports_path_and_language(self):
        (self.root / "unsupported.txt").write_text("old_name\n")
        self.git("add", "unsupported.txt")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "unsupported file")
        command = [
            sys.executable,
            str(SCRIPT),
            "--workspace",
            str(self.root),
            "--base",
            self.git("rev-parse", "HEAD").decode().strip(),
            "--path",
            "unsupported.txt",
            "--owned-path",
            "unsupported.txt",
            "--symbol",
            "old_name",
            "--new-name",
            "new_name",
            "--uvx",
            os.environ["SERENA_CANARY_UVX"],
            "--language-server",
            "python",
            "--check",
            sys.executable,
            "client.py",
        ]
        result = subprocess.run(command, capture_output=True, timeout=150)
        self.assertEqual(result.returncode, 75, result.stderr)
        self.assertFalse(result.stdout)
        event = json.loads((self.root / ".ruflo" / "fallbacks.jsonl").read_text())
        self.assertIn("ignored or unsupported", event["reason"])
        self.assertEqual(event["file"], "unsupported.txt")
        self.assertEqual(event["language"], "python")
        self.assertEqual(event["banner"], result.stderr.decode().strip())

    @unittest.skipUnless(os.environ.get("SERENA_CANARY_UVX"), "requires pinned Serena in the uvx cache")
    def test_native_rename_exports_only_owned_changes(self):
        command = [*self.command, "--uvx", os.environ["SERENA_CANARY_UVX"]]
        check = ["--check", sys.executable, "client.py"]
        rejected = subprocess.run([*command, *check], capture_output=True, timeout=150)
        self.assertEqual(rejected.returncode, 1, rejected.stderr)
        self.assertIn(b"within task ownership", rejected.stderr)
        self.assertFalse(rejected.stdout)
        command += ["--owned-path", "client.py"]
        fail = subprocess.run(
            [*command, "--check", sys.executable, "-c", "raise SystemExit(4)"], capture_output=True, timeout=150
        )
        self.assertEqual(fail.returncode, 1, fail.stderr)
        self.assertIn(b"Validation exited 4".lower(), fail.stderr.lower())
        self.assertFalse(fail.stdout)
        mutate = subprocess.run(
            [
                *command,
                "--check",
                sys.executable,
                "-c",
                "from pathlib import Path; Path('client.py').write_text('changed')",
            ],
            capture_output=True,
            timeout=150,
        )
        self.assertEqual(mutate.returncode, 1, mutate.stderr)
        self.assertIn(b"changed the tracked candidate", mutate.stderr)
        self.assertFalse(mutate.stdout)
        with tempfile.TemporaryDirectory(prefix="serena-invariant-") as work:
            declaration = Path(work) / "invariant.json"
            declaration.write_text(
                json.dumps(
                    {
                        "id": "unit-return",
                        "document": "invariants.md",
                        "statement": "The client expects the renamed symbol to return one.",
                    }
                )
            )
            result = subprocess.run(
                [*command, "--owned-path", "invariants.md", "--record-invariant", str(declaration), *check],
                capture_output=True,
                timeout=150,
            )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(self.git("status", "--porcelain"))
        self.git("apply", "--check", input=result.stdout)
        self.git("apply", input=result.stdout)
        self.assertEqual((self.root / "module.py").read_text(), "def new_name():\n    return 1\n")
        self.assertEqual(
            (self.root / "client.py").read_text(), "from module import new_name\n\nassert new_name() == 1\n"
        )
        note = (self.root / "invariants.md").read_text()
        self.assertEqual(note.count("<!-- serena-invariant:unit-return -->"), 1)
        self.assertIn("Verified against [`new_name`](module.py)", note)
        subprocess.run([sys.executable, "client.py"], cwd=self.root, check=True, timeout=5)

    def test_invariant_record_is_idempotent_and_conflict_checked(self):
        record = ADAPTER["record_invariant"]
        target = self.root / "invariants.md"
        declaration = self.root / "invariant.json"
        value = {"id": "unit-return", "document": "invariants.md", "statement": "The client expects one."}
        declaration.write_text(json.dumps(value))
        with self.assertRaisesRegex(ValueError, "owned Markdown"):
            record(self.root, declaration, set(), "module.py", "new_name")
        record(self.root, declaration, {"invariants.md"}, "module.py", "new_name")
        saved = target.read_bytes()
        record(self.root, declaration, {"invariants.md"}, "module.py", "new_name")
        self.assertEqual(target.read_bytes(), saved)
        declaration.write_text(json.dumps({**value, "statement": "The client expects two."}))
        with self.assertRaisesRegex(ValueError, "different or duplicate"):
            record(self.root, declaration, {"invariants.md"}, "module.py", "new_name")
        self.assertEqual(target.read_bytes(), saved)

    def test_missing_check_rejects_rename(self):
        result = subprocess.run(self.command, capture_output=True, timeout=10)
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertIn(b"--check", result.stderr)
        self.assertFalse(result.stdout)

    def test_wide_reference_fallback_is_bounded(self):
        report = ADAPTER["reference_report"]
        groups = Counter({(f"callers/client_{index}.ts", "Constant", "total"): 1 for index in range(30)})
        result = report(groups, groups, self.root, self.root / "context-state", None)
        self.assertEqual(result["referencesAfter"], 30)
        self.assertEqual(result["referenceEvidence"]["route"], "bounded_read")
        self.assertEqual(len(result["referenceEvidence"]["preview"]), 8)
        event = json.loads((self.root / ".ruflo" / "fallbacks.jsonl").read_text())
        self.assertEqual(
            event["banner"],
            "[FALLBACK: context_mode -> bounded_read | Context Mode could not retrieve wide Serena reference evidence]",
        )

    def test_rename_byte_guard_preserves_crlf_and_rejects_formatting_drift(self):
        verify = ADAPTER["verify_rename_bytes"]
        source = self.root / "module.py"
        before = b"# old_name remains here\r\nfrom os import path  # unused\r\n\r\ndef old_name():\r\n    return 1\r\n"
        source.write_bytes(before)
        self.git("-c", "core.autocrlf=false", "add", "module.py")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "CRLF fixture")
        after = before.replace(b"def old_name", b"def new_name")
        source.write_bytes(after)
        verify(self.root, ["module.py"], "old_name", "new_name")
        for drift in (
            after.replace(b"\r\n", b"\n"),
            after.replace(b"  # unused", b" # unused"),
            after.replace(b"from os import path", b"from pathlib import Path"),
        ):
            source.write_bytes(drift)
            with self.assertRaisesRegex(ValueError, "outside the requested identifier"):
                verify(self.root, ["module.py"], "old_name", "new_name")

    @unittest.skipUnless(
        os.environ.get("SERENA_CANARY_UVX") and os.environ.get("SERENA_CANARY_TSC"),
        "requires pinned Serena and a TypeScript compiler",
    )
    def test_signature_patch_checks_callers_before_reporting_success(self):
        (self.root / "tsconfig.json").write_text(
            '{"compilerOptions":{"strict":true},"include":["**/*.ts"],"exclude":["archived"]}'
        )
        (self.root / "archived").mkdir()
        (self.root / "archived" / "consumer.ts").write_text(
            "import { amount } from '../service';\nexport const total = amount(1);\n"
        )
        definition = self.root / "service.ts"
        caller = self.root / "consumer.ts"
        definition.write_text("export function amount(value: number): number { return value; }\n")
        caller.write_text("import { amount } from './service';\nexport const total = amount(1);\n")
        self.git("add", ".")
        self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "typescript fixture")
        patch = self.root / "candidate.patch"
        command = [
            sys.executable,
            str(SCRIPT),
            "--workspace",
            str(self.root),
            "--base",
            self.git("rev-parse", "HEAD").decode().strip(),
            "--path",
            "service.ts",
            "--symbol",
            "amount",
            "--signature-patch",
            str(patch),
            "--owned-path",
            "service.ts",
            "--owned-path",
            "consumer.ts",
            "--language-server",
            "typescript",
            "--ignore-path",
            "/archived/",
            "--uvx",
            os.environ["SERENA_CANARY_UVX"],
            "--typecheck",
            os.environ["SERENA_CANARY_TSC"],
            "--noEmit",
            "-p",
            "tsconfig.json",
        ]
        definition.write_text("export function amount(value: string): number { return Number(value); }\n")
        patch.write_bytes(self.git("diff", "HEAD", "--", "service.ts", "consumer.ts"))
        rejected = subprocess.run(command, capture_output=True, timeout=250)
        self.assertEqual(rejected.returncode, 1, rejected.stderr)
        self.assertIn(b"TS2345", rejected.stderr)
        self.assertFalse(rejected.stdout)
        caller.write_text("import { amount } from './service';\nexport const total = amount('1');\n")
        patch.write_bytes(self.git("diff", "HEAD", "--", "service.ts", "consumer.ts"))
        goal = subprocess.run(command, capture_output=True, timeout=250)
        self.assertEqual(goal.returncode, 0, goal.stderr)
        report = json.loads(goal.stdout)
        self.assertEqual(report["referenceFilesBefore"], ["consumer.ts"])
        self.assertEqual(report["referenceFilesAfter"], ["consumer.ts"])
        self.assertEqual(report["referencesBefore"], 2)
        self.assertEqual(report["referencesAfter"], 2)
        self.assertEqual(report["typecheck"], "passed")
        tool = ADAPTER
        with tempfile.TemporaryDirectory(prefix="serena-scope-") as state:
            root = Path(state).resolve() / "state"
            tool["configure_scope"](root, ["typescript"], ["/archived/"])
            found = asyncio.run(
                asyncio.wait_for(
                    tool["call_serena"](
                        self.root,
                        root,
                        os.environ["SERENA_CANARY_UVX"],
                        "find_symbol",
                        {"relative_path": ".", "name_path_pattern": "total", "max_matches": 10},
                    ),
                    90,
                )
            )
        symbols = found["structuredContent"]["result"]
        self.assertIn("consumer.ts", symbols)
        self.assertNotIn("archived/", symbols)

        if context_server := os.environ.get("SERENA_CANARY_CONTEXT_SERVER"):
            definition.write_text("export function amount(value: number): number { return value; }\n")
            caller.write_text(
                "import { amount } from './service';\n"
                + "".join(f"export const total{index} = amount(1);\n" for index in range(10))
            )
            self.git("add", "consumer.ts")
            self.git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "wide callers")
            definition.write_text("export function amount(value: string): number { return Number(value); }\n")
            caller.write_text(caller.read_text().replace("amount(1)", "amount('1')"))
            patch.write_bytes(self.git("diff", "HEAD", "--", "service.ts", "consumer.ts"))
            command[command.index("--base") + 1] = self.git("rev-parse", "HEAD").decode().strip()
            check = command.index("--typecheck")
            command[check:check] = ["--context-mode-server", context_server]
            wide = subprocess.run(command, capture_output=True, timeout=250)
            self.assertEqual(wide.returncode, 0, wide.stderr)
            evidence = json.loads(wide.stdout)
            self.assertEqual(evidence["referencesAfter"], 11)
            self.assertEqual(evidence["referenceEvidence"]["route"], "context_mode", wide.stderr)
            self.assertIn("11 before, 11 after", evidence["referenceEvidence"]["excerpt"])
            self.assertNotIn("referenceFilesAfter", evidence)

    def test_no_request_after_incompatible_handshake(self):
        worker = self.root / "worker"
        worker.write_text("""#!/usr/bin/env python3
import json, sys
from pathlib import Path
request = json.loads(input())
print(json.dumps({"jsonrpc":"2.0","id":request["id"],"result":json.loads(Path("reply").read_text())}), flush=True)
for line in sys.stdin:
    Path("unexpected").write_text(line)
    request = json.loads(line)
    if "id" in request:
        print(json.dumps({"jsonrpc":"2.0","id":request["id"],"result":{"content":[]}}), flush=True)
""")
        worker.chmod(0o700)
        for version, caps in [("unsupported", {"tools": {}}), ("2025-03-26", {}), ("2025-03-26", {"tools": False})]:
            with self.subTest(version=version, caps=caps):
                (self.root / "reply").write_text(json.dumps({"protocolVersion": version, "capabilities": caps}))
                with self.assertRaisesRegex(ValueError, "handshake"):
                    asyncio.run(
                        asyncio.wait_for(
                            ADAPTER["call_serena"](self.root, self.root, str(worker), "find_symbol", {}), 10
                        )
                    )
                self.assertFalse((self.root / "unexpected").exists())

    def test_invariant_declaration_rejects_duplicate_keys(self):
        declaration = self.root / "input.json"
        target = self.root / "invariants.md"
        original = target.read_bytes()
        declaration.write_text('{"id":"a","id":"b","document":"invariants.md","statement":"test"}')
        with self.assertRaisesRegex(ValueError, "duplicate"):
            ADAPTER["record_invariant"](self.root, declaration, {target.name}, "module.py", "new_name")
        self.assertEqual(target.read_bytes(), original)

    def test_invariant_output_limit_includes_new_bytes(self):
        declaration = self.root / "input.json"
        target = self.root / "invariants.md"
        original = b"x" * (256 * 1024 - 100)
        target.write_bytes(original)
        declaration.write_text(json.dumps({"id": "a", "document": target.name, "statement": "é" * 60}))
        with self.assertRaisesRegex(ValueError, "edit limit"):
            ADAPTER["record_invariant"](self.root, declaration, {target.name}, "module.py", "new_name")
        self.assertEqual(target.read_bytes(), original)

    def test_wide_reference_retains_late_summary(self):
        report = ADAPTER["reference_report"]
        groups = Counter({("client.ts", "Function", "total"): 11})
        marker = "serenareferencesummary: 11 before, 11 after"
        retrieve = AsyncMock(return_value=["é" * 3000 + marker])
        with patch.dict(report.__globals__, {"index_and_search": retrieve}):
            evidence = report(groups, groups, self.root, self.root / "state", SCRIPT)["referenceEvidence"]
        self.assertEqual(evidence["route"], "context_mode")
        self.assertIn(marker, evidence["excerpt"])
        self.assertLessEqual(len(json.dumps(evidence["excerpt"])) - 2, 2048)
        self.assertTrue(evidence["excerptLimited"])
