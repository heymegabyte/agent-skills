#!/usr/bin/env node
/**
 * Compare catalog paths with the literal fingerprint vocabulary of the installed router.
 * Requires Python 3 and PyYAML. Use --root DIR to inspect a different catalog.
 * --json emits the dashboard report. --ci returns 1 on findings. Scan failures return 2.
 */
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const scan = String.raw`
import ast, json, os, re, runpy, sys
from pathlib import Path

engine = Path(sys.argv[1])
root = Path(sys.argv[2]).resolve(strict=True)
os.environ["AGENT_SKILLS_ROOT"] = str(root)
router = runpy.run_path(str(engine))
tree = ast.parse(engine.read_text(encoding="utf-8"))
vocab = {"concern": [], "stack": [], "org": []}

def add(kind, value):
    if not isinstance(value, str) or not value:
        raise ValueError("Expected a literal fingerprint value")
    if value not in vocab[kind]:
        vocab[kind].append(value)

def field(node):
    if isinstance(node, ast.Subscript) and isinstance(node.value, ast.Name) and node.value.id == "fp":
        return ast.literal_eval(node.slice)
    return ""

for fn in tree.body:
    if not isinstance(fn, ast.FunctionDef) or fn.name not in ("cmd_fingerprint", "_route_snapshot"):
        continue
    for node in sorted(ast.walk(fn), key=lambda n: getattr(n, "lineno", 0)):
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id == "fp" and isinstance(node.value, ast.Dict):
                    for key, value in zip(node.value.keys, node.value.values):
                        if ast.literal_eval(key) == "stack":
                            add("stack", ast.literal_eval(value))
                name = field(target)
                if name == "stack":
                    add("stack", ast.literal_eval(node.value))
                elif name.startswith("is_") and isinstance(node.value, ast.Constant) and node.value.value is True:
                    add("org", name[3:])
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
            if node.func.attr == "append" and field(node.func.value) == "concerns":
                add("concern", ast.literal_eval(node.args[0]))
if not all(vocab.values()):
    raise ValueError("Incomplete router vocabulary")

# Match the router's root and portable sources. Retain numbered submodule coverage.
folders = [d for d in sorted(root.iterdir()) if not d.name.startswith(".")
           and d.name not in ("node_modules", "skills") and d.is_dir()]
canonical = [(d / "SKILL.md", "skill", d.name) for d in folders if (d / "SKILL.md").is_file()]
files = {path for path, _, _ in canonical}
portable = {path for path, _, _ in router["portable_entries"](canonical)}
files.update(portable)
for folder in folders:
    if re.match(r"^[0-9]{2}-", folder.name):
        files.update(p for p in folder.iterdir() if p.suffix == ".md")
rules = root / "rules"
if rules.exists():
    files.update(p for p in rules.iterdir() if p.suffix == ".md")
if not files:
    raise ValueError("No catalog files found")

entries = []
for path in sorted(files):
    file = path.relative_to(root).as_posix()
    resolved = path.resolve(strict=True)
    if root not in resolved.parents or not resolved.is_file():
        raise ValueError(f"Expected a local file: {file}")
    fields, _ = router["parse_frontmatter"](resolved.read_text(encoding="utf-8"), file)
    if path in portable and fields.get("name") != path.parent.name:
        raise ValueError(f"Invalid portable skill name: {file}")
    if fields.get("paths"):
        entries.append([file, fields["paths"]])
json.dump([vocab, entries], sys.stdout)
`;

function audit(root) {
  const result = spawnSync('python3', ['-B', '-c', scan, join(import.meta.dirname, 'skill-router.py'), root], {
    cwd: import.meta.dirname, encoding: 'utf8', timeout: 30000, maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.trim().split('\n').at(-1) || 'Scan failed');
  const [vocab, entries] = JSON.parse(result.stdout);
  const findings = [];
  for (const [file, paths] of entries) {
    for (const path of paths) {
      const kind = /^(concern|stack|org):/.exec(path)?.[1];
      if (kind && !vocab[kind].includes(path.slice(kind.length + 1))) {
        findings.push({ file, path, kind, confidence: 'HIGH', detail: `${kind} not emitted by skill-router.py fingerprint` });
      }
    }
  }
  const summary = { dead: findings.length, liveConcerns: vocab.concern, liveStacks: vocab.stack, liveOrg: vocab.org };
  return { summary, findings };
}

try {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, json: { type: 'boolean' }, ci: { type: 'boolean' },
  } });
  if (values.root !== undefined && !values.root.trim()) throw new Error('Expected a catalog directory');
  const report = audit(resolve(values.root ?? join(import.meta.dirname, '..')));
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('=== dead-path audit ===');
    if (!report.findings.length) console.log('  ✓ 0 dead paths');
    for (const f of report.findings) console.log(`  ✗ ${f.path.padEnd(28)} ${f.file}  (${f.detail})`);
  }
  if (values.ci && report.findings.length) process.exitCode = 1;
} catch (error) {
  console.error('Dead-path audit failed:', error.message);
  process.exitCode = 2;
}
