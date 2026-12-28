"""Run only synthetic local examples. Never fetch registry rules or inspect the host project."""

import json
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

import yaml

TEMPLATES = Path(__file__).resolve().parents[1] / "templates"
STACK = TEMPLATES / "lint-stack"
API = "src/routes/example.ts"
WORKER = "src/worker/main.ts"
SHELL = "scripts/check.sh"

# Each tuple holds the expected source path, a finding and a negative control.
BASE = {
    "no-raw-fetch": (API, 'fetch("/api/list");', "client.list.$get();"),
    "no-direct-db-outside-repo": (API, 'c.env.DB.prepare("SELECT 1");', "repository.list();"),
    "no-hardcoded-secret": (API, 'const key = "sk_' + "live_" + "X" * 24 + '";', 'const pub = "pk_live_public";'),
    "zod-required-on-post": (
        API,
        'app.put("/", async (ctx) => { const body = await ctx.req.json(); });',
        'app.post("/", zValidator("json", schema), (ctx) => ctx.req.valid("json"));',
    ),
    "no-any-type": (API, "let value: any;", "let safe: unknown;"),
    "no-console-log": (API, "console.log(42);", "logger.info(42);"),
    "no-ts-ignore": (API, "// @ts-ignore", 'const directive = "@ts-ignore";'),
    "no-todo-in-code": (API, "// FIXME", 'const state = "TEMP";'),
    "no-placeholder-content": (API, 'const message = "Lorem ipsum";', 'const placeholder = "Search";'),
    "no-empty-catch": (API, "try { run(); } catch {}", "try { run(); } catch (err) { report(err); }"),
    "error-envelope-format": (API, "c.json({message: msg}, 400);", "c.json({message: msg}, 200);"),
    "health-endpoint-exists": (API, 'app.get("/api/health", handler);', 'app.get("/healthcheck", handler);'),
}
INSTALLED = {
    "no-console-log-in-worker": (WORKER, "console.log(42);", "logger.info(42);"),
    "no-bare-any": (API, "function read(x: any) {}", "function parse(x: unknown) {}"),
    "no-ts-ignore": (API, "// @ts-ignore", 'const directive = "@ts-ignore";'),
    "hardcoded-cf-token": (
        WORKER,
        'process.env.CLOUDFLARE_API_TOKEN = "synthetic";',
        "const token = process.env.CLOUDFLARE_API_TOKEN;",
    ),
    "hardcoded-anthropic-key": (
        API,
        'const key = "sk-' + "ant-" + "X" * 45 + '";',
        "const key2 = env.ANTHROPIC_API_KEY;",
    ),
    "no-sed-i-empty-arg-bsd": (SHELL, "sed -i 's/a/b/' file", "sed -i.bak 's/a/b/' file"),
    "no-firstvalue-from-rxjs": ("src/app.service.ts", "firstValueFrom(items);", "items.subscribe(show);"),
    "missing-zod-on-api-body": (
        API,
        'app.post("/", async (c) => { const data = await c.req.json(); });',
        'app.get("/", (c) => { return c.text("ok"); });',
    ),
    "bash-printf-leading-dash-no-separator": (SHELL, "printf '- row'", "printf -- '- row'"),
    "bash-set-u-unicode-var-boundary": (SHELL, 'value="$count\u00d7"', 'safe="${count}\u00d7"'),
    "no-gitlab-megabytelabs-deps": (
        "app/package.json",
        '{"dependencies":{"@megabytelabs/private":"1"}}',
        '{"dependencies":{"public":"1"}}',
    ),
}


class Templates(unittest.TestCase):
    def exercise(self, installed):
        cases = INSTALLED if installed else BASE
        files = (
            [STACK / ".semgrep/baseline.yml", *sorted((STACK / "semgrep-custom").glob("*.yml"))]
            if installed
            else [TEMPLATES / "semgrep-rules/emdash-base.yaml"]
        )
        rules = [r for file in files for r in yaml.safe_load(file.read_text())["rules"]]
        self.assertCountEqual([r["id"] for r in rules], cases.keys())
        for rule in rules:
            self.assertTrue(rule.get("languages"), rule["id"])
        if not shutil.which("semgrep"):
            self.skipTest("Semgrep unavailable after checking rule inventory")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            config = root / ".semgrep"
            if installed:
                installer = TEMPLATES.parent / "bin/install-lint-stack.sh"
                subprocess.run(
                    ["/bin/bash", installer, root, "--config-only"],
                    cwd=root,
                    capture_output=True,
                    timeout=20,
                    check=True,
                )
                for file in files:
                    parent = config / "custom" if file.parent.name == "semgrep-custom" else config
                    self.assertEqual((parent / file.name).read_bytes(), file.read_bytes())
            else:
                config.mkdir()
                shutil.copy(files[0], config)
            sources = {}
            expected = []
            for rule, (path, positive, negative) in cases.items():
                lines = sources.setdefault(path, [])
                expected.append((rule, path, len(lines) + 1))
                lines.extend([positive, negative])
            any_rule = "no-bare-any" if installed else "no-any-type"
            body_rule = "missing-zod-on-api-body" if installed else "zod-required-on-post"
            sources["src/routes/check.ts"] = [
                "const value = input as any;",
                'app.patch("/", auth, async (ctx) => { return await ctx.req.json(); });',
                'app.post("/", zValidator("json", schema), async (ctx) => { return ctx.req.valid("json"); });',
                "// @ts-nocheck",
                'const note = "Type: any";',
                "// sample: any",
            ]
            expected.extend(
                [
                    (any_rule, "src/routes/check.ts", 1),
                    (body_rule, "src/routes/check.ts", 2),
                    ("no-ts-ignore", "src/routes/check.ts", 4),
                ]
            )
            if installed:
                sources["vars.conf"] = ['CLOUDFLARE_API_TOKEN="synthetic"', 'CLOUDFLARE_API_TOKEN="$TOKEN"']
                expected.append(("hardcoded-cf-token", "vars.conf", 1))
                sources["src/test.service.ts"] = ["lastValueFrom(items);"]
                expected.append(("no-firstvalue-from-rxjs", "src/test.service.ts", 1))
                # JSON documents need separate files.
                sources["clean/package.json"] = [sources["app/package.json"].pop()]
                sources["src/main.ts"] = ["console.log(42);"]
            else:
                sources["src/routes/more.ts"] = [
                    "try { send(); } catch (err) {}",
                    'app.get("/healthz", handler);',
                    'app.get("/health", handler);',
                    'ctx.env.DB.prepare("SELECT 1");',
                ]
                expected.extend(
                    [
                        (rule, "src/routes/more.ts", line)
                        for line, rule in enumerate(
                            [
                                "no-empty-catch",
                                "health-endpoint-exists",
                                "health-endpoint-exists",
                                "no-direct-db-outside-repo",
                            ],
                            1,
                        )
                    ]
                )
                sources["src/db/example.ts"] = ['c.env.DB.prepare("SELECT 1");']
                sources["src/example.test.ts"] = ["console.log(42);"]
            for name, lines in sources.items():
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("\n".join(lines) + "\n")
            result = subprocess.run(
                [
                    "semgrep",
                    "scan",
                    "--strict",
                    "--disable-version-check",
                    "--metrics=off",
                    "--quiet",
                    "--no-rewrite-rule-ids",
                    "--config",
                    ".semgrep",
                    "--json",
                    *sources,
                ],
                cwd=root,
                text=True,
                capture_output=True,
                timeout=60,
                env=dict(os.environ, SEMGREP_SEND_METRICS="off", SEMGREP_ENABLE_VERSION_CHECK="0"),
            )
            data = json.loads(result.stdout)
            self.assertFalse(data["errors"], str(data["errors"])[:650])
            self.assertEqual(result.returncode, 0)
            self.assertEqual(set(data["paths"]["scanned"]), set(sources))
            self.assertCountEqual([(r["check_id"], r["path"], r["start"]["line"]) for r in data["results"]], expected)

    def test_standalone(self):
        self.exercise(False)

    def test_installed(self):
        self.exercise(True)


if __name__ == "__main__":
    unittest.main()
