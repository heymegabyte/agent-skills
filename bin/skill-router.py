#!/usr/bin/env python3
"""
~/.claude/bin/skill-router.py
Unified skill router. Loaded by hooks. Provides:
  - Embedding-based semantic top-K (#1)
  - Project fingerprint detection (#2)
  - Phrase-trigger matching (#3)
  - Tier budget enforcement (#4)
  - Pack expansion (#5)
  - Per-tool routing (#6)
  - Session skill caching (#9)

Usage:
  Use CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN for optional Workers AI embeddings.
  Offline routing requires neither. Explicit $slug requests precede incidental trigger matches.

  skill-router.py check-index          # Verify the existing snapshot without updating it
  skill-router.py rebuild-index        # Generate embeddings for every skill/rule
  skill-router.py fingerprint <cwd>    # Emit project fingerprint JSON
  skill-router.py route <prompt> [--cwd PATH] [--tool TOOL] [--offline]
                                       # Resolve full skill manifest for a prompt
  skill-router.py track <skill_id> [--cwd PATH]  # Append used skill to session cache
"""

# PEP 563: defer annotation evaluation so PEP-604 unions (`str | None`) parse on
# Python 3.9 (system python3), not just 3.10+. Keeps the router runnable by hooks.
from __future__ import annotations

import fnmatch
import hashlib
import hmac
import json
import math
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import time
from collections import Counter
from contextlib import closing
from datetime import datetime
from decimal import Decimal
from functools import lru_cache
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

# -----------------------------------------------------------------------------
# Paths
# -----------------------------------------------------------------------------
HOME = Path.home()
CLAUDE_DIR = Path(os.environ.get("AGENT_SKILLS_STATE_ROOT", HOME / ".claude"))
SOURCE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SOURCE_ROOT / "bin/lib"))
from pack_contract import declarations, named_pack  # noqa: E402
from skill_metadata import decode_header, yaml  # noqa: E402

PLUGIN_DIR = Path(os.environ.get("AGENT_SKILLS_ROOT", str(SOURCE_ROOT))).resolve()
DATA_DIR = CLAUDE_DIR / "data"
PROJECTS_DIR = CLAUDE_DIR / "projects"
PACKS_DIR = PLUGIN_DIR / "_packs"
DB_PATH = DATA_DIR / "skills.db"

# Embeddings — Cloudflare Workers AI (free, edge; no OpenAI dependency)
CF_EMBED_MODEL = "@cf/baai/bge-base-en-v1.5"  # 768-dim, free on Workers AI
EMBED_DIM = 768


# Token budget for preamble routing — provider-aware. Lean on DeepSeek's smaller
# context window; generous (bounded) on Claude. Override via EMDASH_ROUTER_BUDGET.
def _default_budget() -> int:
    env = (os.environ.get("EMDASH_ROUTER_BUDGET") or "").strip()
    if env.isdigit():
        return int(env)
    provider = (os.environ.get("ANTHROPIC_BASE_URL", "") + " " + os.environ.get("ANTHROPIC_MODEL", "")).lower()
    if "deepseek" in provider:
        return 54_000  # Up to 38K tier one and 16K for the website recovery set.
    return 200_000  # Claude / default — generous but bounded (was 1_000_000)


DEFAULT_BUDGET_TOKENS = _default_budget()


# -----------------------------------------------------------------------------
# Secrets
# -----------------------------------------------------------------------------
def get_secret(key: str) -> str | None:
    """Read one value from the local credential helper."""
    try:
        out = subprocess.run(
            [str(HOME / ".local/bin/get-secret"), key],
            capture_output=True,
            text=True,
            timeout=5,
        )
        if out.returncode:
            return None
        val = out.stdout.strip()
        if val.startswith('The file "'):
            return None
        return val or None
    except (OSError, subprocess.SubprocessError, UnicodeError):
        return None


# -----------------------------------------------------------------------------
# Frontmatter parser
# -----------------------------------------------------------------------------
def parse_frontmatter(text: str, source="<input>") -> tuple[dict, str]:
    """Only top-level routing fields in the leading YAML document affect discovery."""
    lines = text.splitlines(keepends=True)
    if not lines or lines[0].rstrip() != "---":
        return {}, text
    for end, line in enumerate(lines[1:], 1):
        if line.rstrip() == "---":
            try:
                fields = decode_header(source, [row.rstrip("\r\n") for row in lines[1:end]])
            except (yaml.YAMLError, ValueError, OverflowError, RecursionError) as error:
                raise ValueError(f"{source}: invalid routing metadata ({error})") from error
            return fields, "".join(lines[end + 1 :])
    raise ValueError(f"{source}: missing closing frontmatter delimiter")


def _parse_priority(val) -> int:
    """Robust priority parse — never crash on string priorities like 'high'."""
    if isinstance(val, int):
        return val
    m = {"high": 2, "medium": 2, "med": 2, "normal": 2, "low": 3}
    try:
        return int(val)
    except (ValueError, TypeError):
        return m.get(str(val).strip().lower(), 3)


def portable_entries(root_entries):
    """Index public sources once. Provider-specific nested packages stay local."""
    public = PLUGIN_DIR / "skills"
    if public.is_symlink():
        raise ValueError(f"{public}: expected a regular skills directory")
    try:
        children = sorted(public.iterdir())
    except FileNotFoundError:
        return
    canonical = {path.parent for path, _, _ in root_entries}
    for folder in children:
        if folder.name.startswith(".") or folder.name == "node_modules":
            continue
        if folder.is_symlink():
            target = Path(os.readlink(folder))
            if target.is_absolute() or (public / target).resolve() not in canonical:
                raise ValueError(f"{folder}: unresolved public skill alias")
            continue
        if not folder.is_dir():
            continue
        path = folder / "SKILL.md"
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", folder.name) or path.is_symlink() or not path.is_file():
            raise ValueError(f"{path}: expected a regular portable skill")
        yield path, "skill", "skills/" + folder.name


def discover_skills() -> list[dict]:
    """Walk the plugin dir, return list of {id, type, path, name, description, priority, triggers, paths, pack, body}."""
    # Directory read errors must propagate before a partial scan can prune the index.
    entries = []
    for folder in sorted(PLUGIN_DIR.iterdir()):
        if folder.name.startswith(".") or folder.name in ("skills", "node_modules"):
            continue
        if folder.is_dir() and (folder / "SKILL.md").is_file():
            entries.append((folder / "SKILL.md", "skill", folder.name))
    entries.extend(portable_entries(entries))
    for rule in sorted((PLUGIN_DIR / "rules").iterdir()):
        if rule.suffix == ".md":
            entries.append((rule, "rule", "rules/" + rule.stem))
    out = []
    for path, kind, sid in entries:
        fm, body = parse_frontmatter(path.read_text(encoding="utf-8"), path)
        if sid.startswith("skills/") and fm.get("name") != path.parent.name:
            raise ValueError(f"{path}: portable skill name must match its directory")
        heading = next((line[2:].strip() for line in body.splitlines() if line.startswith("# ")), "")
        out.append(
            {
                "id": sid,
                "type": kind,
                "path": str(path.relative_to(PLUGIN_DIR)),
                "name": path.stem if kind == "rule" else fm.get("name", sid),
                "description": fm.get("description") or heading,
                "priority": _parse_priority(fm.get("priority", 3)),
                "triggers": fm.get("triggers", []),
                "paths": fm.get("paths", []),
                "pack": fm.get("pack", ""),
                "depends_on": fm.get("dependsOn", []),
                "body": body,
            }
        )
    return out


# -----------------------------------------------------------------------------
# Embeddings (Cloudflare Workers AI — @cf/baai/bge-base-en-v1.5, free + edge)
# -----------------------------------------------------------------------------
def embedding_token():
    return (
        os.environ.get("CLOUDFLARE_API_TOKEN") or os.environ.get("CF_API_TOKEN") or get_secret("CLOUDFLARE_API_TOKEN")
    )


def embed_text(text: str, api_key: str | None = None) -> list[float]:
    """Return a single embedding for the truncated input."""
    account = (
        os.environ.get("CLOUDFLARE_ACCOUNT_ID")
        or os.environ.get("CF_ACCOUNT_ID")
        or get_secret("CLOUDFLARE_ACCOUNT_ID")
    )
    token = api_key or embedding_token()
    if not re.fullmatch(r"[A-Za-z0-9_-]+", account or "") or not re.fullmatch(r"[!-~]+", token or ""):
        raise ValueError("Workers AI requires a configured account and scoped API token")
    payload = json.dumps({"text": [text[:4000]]}).encode()
    req = Request(
        f"https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{CF_EMBED_MODEL}",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    req.add_unredirected_header("Authorization", f"Bearer {token}")
    with urlopen(req, timeout=20) as r:
        data = json.loads(r.read())
    if not isinstance(data, dict) or data.get("success") is not True or data.get("errors"):
        raise ValueError("Workers AI rejected the embedding request")
    result = data.get("result")
    rows = result.get("data") if isinstance(result, dict) else None
    if not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], list):
        raise ValueError("Expected one Workers AI embedding")
    return rows[0]


def cosine(a: list[float], b: list[float]) -> float:
    if len(a) != len(b):
        raise ValueError("Cannot compare embeddings of different dimensions")
    na, nb = math.hypot(*a), math.hypot(*b)
    if na == 0 or nb == 0:
        return 0.0
    return sum((x / na) * (b[i] / nb) for i, x in enumerate(a))


# -----------------------------------------------------------------------------
# SQLite store
# -----------------------------------------------------------------------------
SCHEMA = """
CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  path TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 3,
  triggers TEXT NOT NULL DEFAULT '[]',
  paths TEXT NOT NULL DEFAULT '[]',
  pack TEXT NOT NULL DEFAULT '',
  depends_on TEXT NOT NULL DEFAULT '[]',
  body_hash TEXT NOT NULL,
  embedding TEXT,
  tokens INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""


def db_open() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.executescript(SCHEMA)
    columns = {row[1] for row in conn.execute("PRAGMA table_info(skills)").fetchall()}
    if "depends_on" not in columns:
        conn.execute("ALTER TABLE skills ADD COLUMN depends_on TEXT NOT NULL DEFAULT '[]'")
    return conn


def vector_input(skill):
    return f"{skill['name']}\n{skill['description']}\n{skill['body']}"[:4000]


def vector_key(skill):
    payload = [CF_EMBED_MODEL, EMBED_DIM, vector_input(skill)]
    return hashlib.sha256(json.dumps(payload).encode()).hexdigest()


def valid_vector(value):
    if not isinstance(value, list) or len(value) != EMBED_DIM:
        return False
    try:
        return all(type(x) in (float, int) and math.isfinite(x) for x in value) and 0 < math.hypot(*value) < math.inf
    except OverflowError:
        return False


def read_vector(raw):
    if not raw:
        return None
    try:
        value = json.loads(raw)
    except (TypeError, ValueError, RecursionError):
        return None
    return value if valid_vector(value) else None


def estimate_tokens(s: str) -> int:
    # Rough estimate: 1 token ≈ 4 chars
    return max(1, len(s) // 4)


def source_digest(skills: list[dict]) -> str:
    payload = [
        {
            key: skill.get(key)
            for key in ("id", "name", "description", "priority", "triggers", "paths", "pack", "depends_on", "body")
        }
        for skill in skills
    ]
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


def cached_vectors(conn, skills):
    rows = {
        sid: (key, raw)
        for sid, key, raw in conn.execute("SELECT id,body_hash,embedding FROM skills WHERE embedding IS NOT NULL")
    }
    return {
        sk["id"]: rows[sk["id"]][1]
        for sk in skills
        if sk["id"] in rows and rows[sk["id"]][0] == vector_key(sk) and read_vector(rows[sk["id"]][1]) is not None
    }


def publish_index(conn, skills, vectors, rebuild=False):
    """Replace a complete snapshot in one transaction, including metadata-only changes."""
    now = int(time.time())
    with conn:
        for sk in skills:
            raw = vectors.get(sk["id"])
            conn.execute(
                """INSERT INTO skills
                   (id,type,path,name,description,priority,triggers,paths,pack,depends_on,body_hash,embedding,tokens,updated_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                   ON CONFLICT(id) DO UPDATE SET type=excluded.type, path=excluded.path, name=excluded.name,
                   description=excluded.description, priority=excluded.priority, triggers=excluded.triggers,
                   paths=excluded.paths, pack=excluded.pack, depends_on=excluded.depends_on,
                   body_hash=excluded.body_hash, embedding=excluded.embedding, tokens=excluded.tokens,
                   updated_at=excluded.updated_at""",
                (
                    sk["id"],
                    sk["type"],
                    sk["path"],
                    sk["name"],
                    sk["description"],
                    sk["priority"],
                    json.dumps(sk["triggers"]),
                    json.dumps(sk["paths"]),
                    sk["pack"],
                    json.dumps(sk["depends_on"]),
                    vector_key(sk) if raw else "",
                    raw,
                    estimate_tokens(sk["body"]),
                    now,
                ),
            )
        ids = {sk["id"] for sk in skills}
        removed = [(sid,) for (sid,) in conn.execute("SELECT id FROM skills") if sid not in ids]
        conn.executemany("DELETE FROM skills WHERE id=?", removed)
        metadata = {"last_metadata_sync": str(now), "source_digest": source_digest(skills)}
        if rebuild:
            metadata["last_rebuild"] = str(now)
        conn.executemany("INSERT OR REPLACE INTO meta(key,value) VALUES(?,?)", metadata.items())


def check_index() -> dict:
    """Compare routing fields and source content without opening the writer."""
    skills = discover_skills()
    uri = DB_PATH.resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True, timeout=2)) as conn:
        conn.execute("BEGIN")
        if conn.execute("PRAGMA quick_check(1)").fetchall() != [("ok",)]:
            raise ValueError("index integrity")
        meta = dict(conn.execute("SELECT key,value FROM meta"))
        if not skills or meta.get("source_digest") != source_digest(skills):
            raise ValueError("index source mismatch")
        fields = ("id", "type", "path", "name", "description", "priority", "triggers", "paths", "pack", "depends_on")
        rows = conn.execute("SELECT " + ",".join(fields) + ",tokens FROM skills ORDER BY id").fetchall()
        expected = sorted(
            [
                (
                    *(json.dumps(sk[k]) if k in ("triggers", "paths", "depends_on") else sk[k] for k in fields),
                    estimate_tokens(sk["body"]),
                )
                for sk in skills
            ]
        )
        if rows != expected:
            raise ValueError("index row mismatch")
        return {"syncedAt": int(meta["last_metadata_sync"]), "entries": len(rows)}


def cmd_sync_metadata(quiet: bool = False, snapshot: sqlite3.Connection | None = None):
    """Refresh source fields without requesting embeddings."""
    skills = discover_skills()
    with closing(db_open()) as conn:
        conn.execute("BEGIN IMMEDIATE")
        vectors = cached_vectors(conn, skills)
        publish_index(conn, skills, vectors)
    # A different checkout can publish immediately. Route from the same inputs
    # without holding a shared lock across project inspection or embedding calls.
    if snapshot is not None:
        snapshot.executescript(SCHEMA)
        publish_index(snapshot, skills, vectors)
    if not quiet:
        print(f"[skill-router] metadata synced for {len(skills)} skills/rules (keyless, no embeddings)")


def cmd_rebuild_index():
    """Stage vectors outside the transaction and reject outdated snapshots."""
    skills = discover_skills()
    with closing(db_open()) as conn:
        vectors = cached_vectors(conn, skills)
        skipped = len(vectors)
        pending = [sk for sk in skills if sk["id"] not in vectors]
        if pending:
            api_key = embedding_token()
            if not api_key:
                sys.exit("Workers AI is unavailable for embedding rebuild")
        for sk in pending:
            try:
                value = embed_text(vector_input(sk), api_key)
                if not valid_vector(value):
                    raise ValueError("invalid embedding shape or components")
                vectors[sk["id"]] = json.dumps(value, allow_nan=False)
            except Exception as error:
                print(f"[skill-router] embed failed for {sk['id']} ({type(error).__name__})", file=sys.stderr)
                raise SystemExit(1) from error
        conn.execute("BEGIN IMMEDIATE")
        if source_digest(discover_skills()) != source_digest(skills):
            raise RuntimeError("Source changed during rebuild. Index was not updated.")
        publish_index(conn, skills, vectors, rebuild=True)
    print(f"[skill-router] done — {len(pending)} updated, {skipped} skipped")


# -----------------------------------------------------------------------------
# Project fingerprint (#2)
# -----------------------------------------------------------------------------
def cmd_fingerprint(cwd: str | None = None) -> dict:
    """Inspect cwd; return {stack, concerns, scale, org_type, has_payments, …}."""
    cwd_p = Path(cwd or os.getcwd()).resolve()
    fp = {
        "cwd": str(cwd_p),
        "stack": "unknown",
        "concerns": [],
        "scale": "solo",
        "has_payments": False,
        "has_ai": False,
        "has_auth": False,
        "is_website_build": False,
        "is_internal_app": False,
        "is_nonprofit": False,
        "is_saas": False,
        "frameworks": [],
        "languages": [],
    }
    if not cwd_p.exists():
        return fp

    # package.json signals
    pkg_path = cwd_p / "package.json"
    if pkg_path.exists():
        try:
            pkg = json.loads(pkg_path.read_text())
            if not isinstance(pkg, dict):
                pkg = {}
            deps = {
                name
                for field in ("dependencies", "devDependencies")
                if isinstance(pkg.get(field), dict)
                for name in pkg[field]
            }
            shared = {name.partition("/")[2] for name in deps if name.startswith(("@theme.tools/", "@theme-tools/"))}
            if "@angular/core" in deps:
                fp["stack"] = "angular-nx"
                fp["frameworks"].append("angular")
            elif "react" in deps and "vite" in deps:
                fp["stack"] = "react-vite"
                fp["frameworks"].append("react")
            elif "next" in deps:
                fp["stack"] = "react-next"
                fp["frameworks"].append("next")
            elif "astro" in deps:
                fp["stack"] = "astro"
                fp["frameworks"].append("astro")
            elif "hono" in deps and "react" not in deps:
                fp["stack"] = "hono-only"
                fp["frameworks"].append("hono")
            if "stripe" in deps or "@stripe/stripe-js" in deps:
                fp["has_payments"] = True
                fp["concerns"].append("stripe-billing")
            if "square" in deps:
                fp["has_payments"] = True
                fp["concerns"].append("square-payments")
            if any(d in deps for d in ("resend", "@aws-sdk/client-ses", "nodemailer", "postmark", "@sendgrid/mail")):
                fp["concerns"].append("email")
            if any(
                d in deps
                for d in (
                    "shopify",
                    "@shopify/hydrogen",
                    "@shopify/storefront-api-client",
                    "@medusajs/medusa",
                    "swell-js",
                    "snipcart",
                    "@commercelayer/sdk",
                )
            ):
                fp["concerns"].append("ecommerce")
            if "@anthropic-ai/sdk" in deps or "openai" in deps:
                fp["has_ai"] = True
                fp["concerns"].append("ai-features")
            if "@clerk/clerk-sdk-node" in deps or "@clerk/backend" in deps:
                fp["has_auth"] = True
                fp["concerns"].append("auth")
            if "better-auth" in deps or "auth" in shared:
                fp["has_auth"] = True
                fp["concerns"].append("auth")
            if "nx" in deps or "@nx/workspace" in deps:
                fp["frameworks"].append("nx")
                fp["concerns"].append("nx-workspace")
            if pkg.get("workspaces"):
                fp["concerns"].append("monorepo")
            if "@hono/zod-validator" in deps or "drizzle-orm" in deps:
                fp["concerns"].append("hono-stack")
            if "playwright" in deps or "@playwright/test" in deps:
                fp["concerns"].append("e2e-testing")
            if "telemetry" in shared or any(
                d in deps
                for d in (
                    "@sentry/node",
                    "@sentry/cloudflare",
                    "posthog-node",
                    "posthog-js",
                    "@opentelemetry/api",
                    "@axiomhq/js",
                )
            ):
                fp["concerns"].append("observability")
            if "agent-ui" in shared or any(
                d in deps
                for d in ("@ag-ui/client", "@ag-ui/core", "@json-render/core", "@json-render/react", "@xyflow/react")
            ):
                fp["concerns"].append("agent-ui")
            if shared & {"auth", "integrations", "kb"} or any(
                d in deps for d in ("better-auth", "@nangohq/node", "@activepieces/pieces-framework", "@infisical/sdk")
            ):
                fp["concerns"].append("identity-knowledge-integrations")
            if shared & {"blog", "media-video"} or any(
                d in deps for d in ("@udecode/plate", "platejs", "remotion", "@remotion/player", "@remotion/renderer")
            ):
                fp["concerns"].append("content-media")
            if shared:
                fp["concerns"].append("shared-platform")
            if any(d in deps for d in ("yjs", "@automerge/automerge", "@liveblocks/client", "partykit", "partysocket")):
                fp["concerns"].append("realtime")
            fp["languages"].append("typescript" if (cwd_p / "tsconfig.json").exists() else "javascript")
            if (cwd_p / "tsconfig.json").exists():
                fp["concerns"].append("typescript")
        except Exception:
            pass

    # wrangler signal
    configs = ("wrangler.toml", "wrangler.jsonc", "wrangler.json")
    if any((cwd_p / name).is_file() for name in configs):
        fp["concerns"].append("cloudflare-workers")
        try:
            for f in configs:
                p = cwd_p / f
                if p.exists():
                    content = p.read_text().lower()
                    if "d1_database" in content:
                        fp["concerns"].append("d1-database")
                    if "r2_bucket" in content:
                        fp["concerns"].append("r2-storage")
                    if "[ai]" in content or '"ai"' in content:
                        fp["concerns"].append("workers-ai")
        except Exception:
            pass

    # Python project signals
    if (cwd_p / "pyproject.toml").exists() or (cwd_p / "requirements.txt").exists():
        fp["languages"].append("python")
        if fp["stack"] == "unknown":
            fp["stack"] = "python"
    if (cwd_p / "bun.lock").exists() or (cwd_p / "bun.lockb").exists():
        fp["concerns"].append("bun")
    if (cwd_p / "package.json").exists():
        fp["concerns"].append("software-project")

    # Marker file signals
    for f in cwd_p.iterdir():
        if not f.is_file():
            continue
        name = f.name.lower()
        if name in {"_research.json", "_brand.json", "_url_inventory.json", "_competitor_aggregate.json"}:
            fp["is_website_build"] = True
            fp["concerns"].append("website-build")
        if name in {"form_990.pdf", "_nonprofit.json"} or "nonprofit" in name:
            fp["is_nonprofit"] = True
        if name in {"theme.tools.json", "platform-stack.json"}:
            fp["concerns"].append("shared-platform")

    # CLAUDE.md signals
    claude_md = cwd_p / "CLAUDE.md"
    if claude_md.exists():
        try:
            content = claude_md.read_text().lower()
            if "saas" in content or "subscription" in content or "pricing" in content:
                fp["is_saas"] = True
            if "nonprofit" in content or "501(c)(3)" in content or "donation" in content:
                fp["is_nonprofit"] = True
            if "internal" in content and ("dashboard" in content or "admin" in content):
                fp["is_internal_app"] = True
        except Exception:
            pass

    # Dedupe concerns
    fp["concerns"] = list(dict.fromkeys(fp["concerns"]))
    fp["frameworks"] = list(dict.fromkeys(fp["frameworks"]))
    fp["languages"] = list(dict.fromkeys(fp["languages"]))

    return fp


def fingerprint_path(cwd: str) -> Path:
    """Cached fingerprint path per encoded cwd."""
    encoded = cwd.replace("/", "-").lstrip("-")
    return PROJECTS_DIR / encoded / "fingerprint.json"


def session_cache_path(cwd: str, session_id: str | None = None) -> Path:
    project = hashlib.sha256(os.fsencode(Path(cwd).resolve())).hexdigest()
    session = session_id if session_id is not None else os.environ.get("AGENT_SKILLS_SESSION_ID", "default")
    label = re.sub(r"[^A-Za-z0-9_-]+", "-", session[:40]).strip("-") or "session"
    digest = hashlib.sha256(os.fsencode(session)).hexdigest()
    return PROJECTS_DIR / project / f"active-skills-{label}-{digest}.json"


SESSION_IDLE_SECONDS = 24 * 60 * 60


def recent_skills(path: Path, now: int) -> list[str]:
    """Treat malformed or expired session hints as a cold start."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError, RecursionError):
        return []
    if not isinstance(data, dict):
        return []
    updated = data.get("updated_at")
    active = data.get("active")
    if type(updated) is not int or not 0 <= now - updated < SESSION_IDLE_SECONDS:
        return []
    if not isinstance(active, list) or not all(
        isinstance(sid, str) and sid.strip() and sid.isprintable() for sid in active
    ):
        return []
    return list(dict.fromkeys(active))


# -----------------------------------------------------------------------------
# Pack resolution (#5)
# -----------------------------------------------------------------------------
def routable_members(members: list[str]) -> list[str]:
    return [member for member in members if not member.startswith("bin/")]


def resolve_pack(pack_name: str) -> list[str]:
    return routable_members(named_pack(PACKS_DIR, pack_name))


def all_packs() -> dict[str, list[str]]:
    return {name: routable_members(ids) for name, ids in declarations(PACKS_DIR).items()}


# -----------------------------------------------------------------------------
# Per-tool routing (#6)
# -----------------------------------------------------------------------------
BROWSER_GUIDANCE = ["rules/computer-use-safety", "rules/browser-automation-routing"]
TOOL_TO_SKILLS = {
    # Clients may normalize hyphens in the server name. Keep the full namespace delimiter.
    "mcp__cua-driver__": ["rules/computer-use-safety"],
    "mcp__cua_driver__": ["rules/computer-use-safety"],
    "mcp__cua-driver__browser_": BROWSER_GUIDANCE,
    "mcp__cua_driver__browser_": BROWSER_GUIDANCE,
    "mcp__cua-driver__get_browser_state": BROWSER_GUIDANCE,
    "mcp__cua_driver__get_browser_state": BROWSER_GUIDANCE,
    "mcp__browsermcp__": BROWSER_GUIDANCE,
    "mcp__stagehand__": BROWSER_GUIDANCE,
    "mcp__chrome-devtools__": BROWSER_GUIDANCE,
    "mcp__chrome_devtools__": BROWSER_GUIDANCE,
    # Playwright tools → testing skills
    "mcp__playwright__": [
        *BROWSER_GUIDANCE,
        "07-quality-and-verification",
        "rules/e2e-testing",
        "rules/verification-loop",
    ],
    "mcp__plugin_playwright_": [*BROWSER_GUIDANCE, "07-quality-and-verification", "rules/e2e-testing"],
    # CF tools → CF skills
    "mcp__plugin_cloudflare_": [
        "05-architecture-and-stack",
        "rules/cloudflare-lock-in-is-leverage",
        "rules/hono-api",
        "08-deploy-and-runtime-verification",
    ],
    # Sentry → observability
    "mcp__plugin_sentry_": ["13-observability-and-growth", "rules/error-recovery"],
    "mcp__sentry__": ["13-observability-and-growth", "rules/error-recovery"],
    # Stripe → payments
    "mcp__stripe__": ["13-observability-and-growth", "rules/payments"],
    # PostHog → analytics
    "mcp__posthog__": ["13-observability-and-growth"],
    # Resend → email
    "mcp__plugin_resend_": ["13-observability-and-growth"],
    "mcp__resend__": ["13-observability-and-growth"],
    # Computer use → safety
    "mcp__desktop-control__": ["rules/computer-use-safety", "rules/full-autonomy"],
    "mcp__computer-use__": ["rules/computer-use-safety", "rules/full-autonomy"],
    # GitHub → repo + CI
    "mcp__github__": ["08-deploy-and-runtime-verification", "rules/main-only-branch"],
    "mcp__github-mcp__": ["08-deploy-and-runtime-verification"],
    # Research
    "WebFetch": ["rules/fetch-defaults"],
    "mcp__firecrawl__": ["rules/fetch-defaults"],
    # Bash with specific commands
    "Bash:wrangler": [
        "05-architecture-and-stack",
        "08-deploy-and-runtime-verification",
        "rules/cloudflare-lock-in-is-leverage",
    ],
    "Bash:npm test": ["07-quality-and-verification", "rules/e2e-testing"],
    "Bash:npm run e2e": ["07-quality-and-verification", "rules/e2e-testing"],
    "Bash:npm run deploy": ["08-deploy-and-runtime-verification", "rules/verification-loop"],
}


def tool_to_skills(tool: str, command: str = "") -> list[str]:
    """Map tool + optional command to skill list."""
    out = []
    # Direct prefix match
    for pat, skills in TOOL_TO_SKILLS.items():
        if ":" in pat:
            t, _, c = pat.partition(":")
            if tool == t and c in command:
                out.extend(skills)
        elif tool.startswith(pat) or tool == pat:
            out.extend(skills)
    return list(dict.fromkeys(out))


# -----------------------------------------------------------------------------
# Phrase trigger matching (#3)
# -----------------------------------------------------------------------------
@lru_cache(maxsize=2048)
def trigger_pattern(phrase: str) -> re.Pattern[str]:
    """Cache catalog patterns only. A placeholder matches one non-whitespace token."""
    parts = re.split(r"(\{[^}]+\})", phrase)
    pattern = "".join(r"[^\s]+" if part.startswith("{") else re.escape(part) for part in parts)
    return re.compile(rf"(?<![a-z0-9]){pattern}(?![a-z0-9])")


def explicit_skills(prompt: str, conn: sqlite3.Connection) -> list[str]:
    """Resolve whole $skill and skills/skill references, including root aliases."""
    refs = re.findall(
        r"(?<![\w./$-])(?:\$|skills/)([a-z0-9]+(?:-[a-z0-9]+)*)(?:/SKILL\.md)?(?![\w/-]|\.\w)",
        prompt,
        re.IGNORECASE | re.ASCII,
    )
    if not refs:
        return []
    lookup = {}
    for sid, name in conn.execute("SELECT id, name FROM skills WHERE type='skill' ORDER BY id"):
        lookup[sid.lower()] = sid
        lookup.setdefault(name.lower(), sid)
    return list(dict.fromkeys(lookup[name.lower()] for name in refs if name.lower() in lookup))


def matching_phrases(prompt: str, conn: sqlite3.Connection) -> dict[str, list[str]]:
    """Collect all matching declarations, independent of frontmatter order."""
    prompt_lower = prompt.lower()
    cur = conn.execute("SELECT id, triggers FROM skills WHERE triggers != '[]'")
    out: dict[str, list[str]] = {}
    for sid, triggers_json in cur.fetchall():
        try:
            triggers = json.loads(triggers_json)
        except json.JSONDecodeError:
            continue
        for trig in triggers:
            phrase = trig.lower()
            if trigger_pattern(phrase).search(prompt_lower):
                out.setdefault(sid, []).append(phrase)
    return out


def match_triggers(prompt: str, conn: sqlite3.Connection) -> list[str]:
    """Return matching IDs once, including when several phrases match."""
    return list(matching_phrases(prompt, conn))


def phrase_specificity(phrases: list[str], skill_name: str) -> tuple[int, bool]:
    """Rank literal words, breaking ties with the declared skill name."""
    best = (0, False)
    for phrase in phrases:
        words = re.sub(r"\{[^}]+\}", " ", phrase).split()
        exact = bool(skill_name) and "-".join(phrase.split()) == skill_name.lower()
        best = max(best, (len(words), exact))
    return best


# -----------------------------------------------------------------------------
# Top-K embedding search (#1)
# -----------------------------------------------------------------------------
def embedding_topk(prompt: str, conn: sqlite3.Connection, k: int = 8) -> list[tuple[str, float]]:
    """Return [(skill_id, similarity)] sorted desc."""
    if os.environ.get("AGENT_SKILLS_DISABLE_EMBEDDINGS") == "1":
        return []
    if not conn.execute("SELECT 1 FROM skills WHERE embedding IS NOT NULL LIMIT 1").fetchone():
        return []
    api_key = embedding_token()
    if not api_key:
        return []
    try:
        prompt_emb = embed_text(prompt, api_key)
    except (URLError, KeyError, OSError, ValueError):
        return []
    if not valid_vector(prompt_emb):
        return []
    out = []
    cur = conn.execute("SELECT id, embedding FROM skills WHERE embedding IS NOT NULL")
    for sid, emb_json in cur.fetchall():
        emb = read_vector(emb_json)
        if emb is None:
            continue
        sim = cosine(prompt_emb, emb)
        out.append((sid, sim))
    out.sort(key=lambda x: (-x[1], x[0]))
    return out[:k]


def _lexical_terms(value: str) -> list[str]:
    """Normalize deterministic router terms without network or model dependencies."""
    return re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", value.lower())


def lexical_topk(prompt: str, conn: sqlite3.Connection, k: int = 8) -> list[tuple[str, float]]:
    """Rank names, descriptions, and triggers with BM25 as the keyless fallback."""
    query_terms = _lexical_terms(prompt)
    if not query_terms:
        return []
    documents = []
    document_frequency: dict[str, int] = {}
    for sid, name, description, triggers_json in conn.execute("SELECT id,name,description,triggers FROM skills"):
        try:
            triggers = json.loads(triggers_json)
        except json.JSONDecodeError:
            triggers = []
        terms = _lexical_terms(f"{name} {name} {description} {' '.join(triggers)}")
        documents.append((sid, terms))
        for term in set(terms):
            document_frequency[term] = document_frequency.get(term, 0) + 1
    if not documents:
        return []
    average_length = sum(len(terms) for _, terms in documents) / len(documents) or 1.0
    unique_query_terms = set(query_terms)
    ranked = []
    for sid, terms in documents:
        frequencies = Counter(terms)
        score = 0.0
        for term in sorted(unique_query_terms.intersection(frequencies)):
            frequency = frequencies[term]
            containing = document_frequency.get(term, 0)
            inverse_document_frequency = math.log(1 + (len(documents) - containing + 0.5) / (containing + 0.5))
            normalization = frequency + 1.2 * (1 - 0.75 + 0.75 * len(terms) / average_length)
            score += inverse_document_frequency * (frequency * 2.2) / normalization
        if score > 0:
            ranked.append((sid, score))
    return sorted(ranked, key=lambda item: (-item[1], item[0]))[:k]


# -----------------------------------------------------------------------------
# Tier budget (#4)
# -----------------------------------------------------------------------------
REASON_PRIORITY_BUMP = {
    "tier-1 always": -100,  # IMMUTABLE — priority:1 reserved before all else,
    # never budget-dropped (the always-load-budget gate
    # keeps this set <38K so it always fits). Was 0, which
    # let trigger-match(-3) outrank it and drop `always`.
    "trigger-match": -3,  # explicit phrase = strong signal — loads first
    "pack:": -3,  # pack named in prompt — loads first
    "semantic": -2,  # embedding top-K — high confidence
    "tool:": -2,  # tool-activated — relevant to current op
    "session-cache": -1,  # known to be used recently — soft prefer
    "path-match": 0,  # paths-wildcard doesn't bump
}


def reason_priority(reason: str, base_priority: int) -> float:
    """Apply reason-based priority bump. Lower = loads first."""
    for prefix, bump in REASON_PRIORITY_BUMP.items():
        if reason.startswith(prefix):
            return base_priority + bump
    return base_priority


# Complement literal manifest phrases with site-specific requests and domains.
# Qualify ambiguous verbs such as "rebuild" with their object.
SITE_REQUEST = re.compile(
    r"\b(?:website[-\s]+build|site generation|master site template)\b"
    r"|\b(?:build|rebuild|redesign|make|create|generate|design|clone|launch|finish|revamp)\s+"
    r"(?:(?:me|us|a|an|my|our|the|new|existing|another)\s+){0,4}"
    r"(?:website|site|landing\s+page)\b"
    r"|\b(?:rebuild|redesign|revamp|clone(?:\s+and\s+improve)?)\s+"
    r"(?:https?://)?(?:[a-z0-9-]+\.)+[a-z]{2,63}(?=[/:?#\s,!.]|$)",
    re.IGNORECASE,
)


SITE_RECOVERY = (
    "rules/website-build-manifest",
    "02-goal-and-brief",
    "16-cinematic-website-prime-directive",
    "rules/website-build-doctrine",
    "rules/competitor-research",
    "rules/verification-loop",
    "rules/projectsites-cloudflare-first",
)


def apply_budget(
    selections: list[tuple[str, str]],
    conn: sqlite3.Connection,
    budget_tokens: int = DEFAULT_BUDGET_TOKENS,
    reserved=(),
    named=(),
    phrases: dict[str, list[str]] | None = None,
) -> list[str]:
    """Fit complete groups in mandatory, reserved, direct, then supporting order.
    selections = [(skill_id, reason)]"""
    if not selections:
        return []
    skill_ids = [s[0] for s in selections]
    reason_map = dict(selections)
    rank = {sid: index for index, sid in enumerate(named)}
    cur = conn.execute(
        f"SELECT id, priority, tokens, depends_on, type, name FROM skills WHERE id IN ({','.join('?' * len(skill_ids))})",
        skill_ids,
    )
    rows = []
    dependencies = {}
    for sid, pri, toks, raw, kind, name in cur.fetchall():
        dependencies[sid] = json.loads(raw)
        reason = reason_map[sid]
        if reason == "tier-1 always":
            tier = 0
        elif sid in reserved:
            tier = 1
        elif reason == "trigger-match":
            tier = 2
        else:
            tier = 3
        order = rank.get(sid, len(rank)) if tier == 2 else 0
        words, exact = (0, False)
        if tier == 2 and phrases:
            words, exact = phrase_specificity(phrases.get(sid, []), name if kind == "skill" else "")
        rows.append((sid, (tier, order, -words, not exact, reason_priority(reason, pri)), toks))
    # Size and stable ID break ties only within the same class and priority.
    rows.sort(key=lambda r: (r[1], r[2], r[0]))
    costs = {sid: tokens for sid, _, tokens in rows}
    accepted = set()
    used = 0
    for sid, _, _ in rows:
        if sid in accepted or reason_map[sid].startswith("dependency:"):
            continue
        group = set()
        pending = [sid]
        while pending:
            current = pending.pop()
            if current not in accepted and current not in group:
                group.add(current)
                pending.extend(dependencies.get(current, ()))
        if not group.issubset(costs):
            continue
        cost = sum(costs[item] for item in group)
        if used + cost <= budget_tokens:
            accepted.update(group)
            used += cost
    return [sid for sid, _, _ in rows if sid in accepted]


# -----------------------------------------------------------------------------
# Path matching (#2 applies fingerprint to skill `paths`)
# -----------------------------------------------------------------------------
def path_match(skill_paths: list[str], fingerprint: dict) -> bool:
    """Return True if skill's paths constraint allows this project."""
    if not skill_paths:
        return True
    cwd = fingerprint.get("cwd", "")
    for pattern in skill_paths:
        # Glob-like patterns operating on fingerprint
        if pattern.startswith("stack:"):
            if fingerprint.get("stack") == pattern[6:]:
                return True
        elif pattern.startswith("concern:"):
            if pattern[8:] in fingerprint.get("concerns", []):
                return True
        elif pattern.startswith("org:"):
            if fingerprint.get(f"is_{pattern[4:]}", False):
                return True
        elif pattern == "*":
            return True
        elif fnmatch.fnmatch(cwd, pattern) or fnmatch.fnmatch(Path(cwd).name, pattern):
            return True
    return False


# -----------------------------------------------------------------------------
# Main router — unified route command
# -----------------------------------------------------------------------------
ROUTABLE_EVIDENCE_READINESS = {"declared", "locally_tested", "sandbox_verified", "production_observed"}
ROUTABLE_EVIDENCE_BUDGET_STATES = {"within_budget", "partial", "exhausted", "cancelled"}
ROUTABLE_EVIDENCE_IDENTIFIER = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$")


def _parse_routable_timestamp(value, field: str) -> float:
    # fromisoformat also accepts non-RFC separators and normalizes invalid offset minutes.
    match = isinstance(value, str) and re.fullmatch(
        r"(\d{4}-\d{2}-\d{2})[Tt](\d{2}:\d{2}:\d{2})(?:\.(\d+))?([Zz]|[+-]\d{2}:[0-5]\d)",
        value,
        re.ASCII,
    )
    if not match:
        raise ValueError(f"research evidence {field} is invalid")
    date, clock, fraction, offset = match.groups()
    micros = (fraction or "")[:6].ljust(6, "0")
    zone = "+00:00" if offset.upper() == "Z" else offset
    try:
        return datetime.fromisoformat(f"{date}T{clock}.{micros}{zone}").timestamp()
    except (ValueError, OverflowError, OSError):
        raise ValueError(f"research evidence {field} is invalid") from None


def _validate_identifier(value, field: str) -> str:
    if not isinstance(value, str) or not ROUTABLE_EVIDENCE_IDENTIFIER.fullmatch(value):
        raise ValueError(f"research evidence {field} is invalid")
    return value


def _validate_identifier_list(value, field: str, require_nonempty: bool = False) -> list[str]:
    if not isinstance(value, list) or len(value) > 128 or (require_nonempty and not value):
        raise ValueError(f"research evidence {field} is invalid")
    identifiers = [_validate_identifier(item, field) for item in value]
    if len(identifiers) != len(set(identifiers)):
        raise ValueError(f"research evidence {field} contains duplicates")
    return identifiers


def _broker_evidence_json(value: object) -> str:
    """Canonicalize the broker's evidence schema with its ASCII field names."""
    if isinstance(value, dict):
        return (
            "{"
            + ",".join(json.dumps(key) + ":" + _broker_evidence_json(entry) for key, entry in sorted(value.items()))
            + "}"
        )
    if isinstance(value, list):
        return "[" + ",".join(map(_broker_evidence_json, value)) + "]"
    if isinstance(value, float):
        if not math.isfinite(value):
            raise ValueError("research evidence contains a nonfinite number")
        if value == 0:
            return "0"
        if 1e-6 <= abs(value) < 1e21:
            fixed = format(Decimal(repr(value)), "f")
            return fixed.rstrip("0").rstrip(".") if "." in fixed else fixed
        mantissa, exponent = repr(value).split("e")
        return f"{mantissa.removesuffix('.0')}e{int(exponent):+d}"
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def load_routable_evidence(
    path: str, expected_tenant: str = "", expected_environment: str = "", now: int | None = None
) -> dict:
    def unique_fields(pairs):
        obj = dict(pairs)
        if len(obj) != len(pairs):
            raise ValueError("research evidence contains duplicate fields")
        return obj

    artifact = json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=unique_fields)
    required = {
        "schemaVersion",
        "artifactId",
        "tenantId",
        "environmentId",
        "generatedAt",
        "expiresAt",
        "readiness",
        "evidence",
        "contradictions",
        "unresolvedQuestions",
        "budgetStatus",
        "integrityDigest",
    }
    if not isinstance(artifact, dict) or set(artifact) - required:
        raise ValueError("research evidence has invalid fields")
    if not required.issubset(artifact):
        raise ValueError(f"research evidence missing fields: {sorted(required - set(artifact))}")
    if artifact["schemaVersion"] != "1.0.0":
        raise ValueError("unsupported research evidence schemaVersion")
    _validate_identifier(artifact["artifactId"], "artifactId")
    _validate_identifier(artifact["tenantId"], "tenantId")
    _validate_identifier(artifact["environmentId"], "environmentId")
    if expected_tenant and artifact["tenantId"] != expected_tenant:
        raise ValueError("research evidence tenant scope mismatch")
    if expected_environment and artifact["environmentId"] != expected_environment:
        raise ValueError("research evidence environment scope mismatch")
    if not isinstance(artifact["integrityDigest"], str) or not re.fullmatch(
        "[a-f0-9]{64}", artifact["integrityDigest"]
    ):
        raise ValueError("research evidence integrity mismatch")
    canonical = {key: value for key, value in artifact.items() if key != "integrityDigest"}
    broker_digest = hashlib.sha256(_broker_evidence_json(canonical).encode("utf-8")).hexdigest()
    legacy = json.dumps(canonical, sort_keys=True, separators=(",", ":"), allow_nan=False)
    legacy_digest = hashlib.sha256(legacy.encode("utf-8")).hexdigest()
    if not any(hmac.compare_digest(digest, artifact["integrityDigest"]) for digest in (broker_digest, legacy_digest)):
        raise ValueError("research evidence integrity mismatch")
    current = time.time() if now is None else now
    generated = _parse_routable_timestamp(artifact["generatedAt"], "generatedAt")
    expires = _parse_routable_timestamp(artifact["expiresAt"], "expiresAt")
    if generated > current + 300:
        raise ValueError("research evidence generatedAt is in the future")
    if expires <= current:
        raise ValueError("research evidence is stale")
    if expires <= generated:
        raise ValueError("research evidence expiry must follow generation")
    if not isinstance(artifact["readiness"], str) or artifact["readiness"] not in ROUTABLE_EVIDENCE_READINESS:
        raise ValueError("research evidence readiness is invalid")
    if not isinstance(artifact["budgetStatus"], str) or artifact["budgetStatus"] not in ROUTABLE_EVIDENCE_BUDGET_STATES:
        raise ValueError("research evidence budgetStatus is invalid")
    contradictions = artifact["contradictions"]
    if not isinstance(contradictions, list) or len(contradictions) > 1000:
        raise ValueError("research evidence contradictions is invalid")
    contradiction_ids = set()
    for index, contradiction in enumerate(contradictions):
        if not isinstance(contradiction, dict) or set(contradiction) != {"id", "summary"}:
            raise ValueError(f"research evidence contradictions[{index}] is invalid")
        contradiction_id = _validate_identifier(contradiction.get("id"), f"contradictions[{index}].id")
        if contradiction_id in contradiction_ids:
            raise ValueError("research evidence contradiction ids contain duplicates")
        if (
            not isinstance(contradiction.get("summary"), str)
            or not contradiction["summary"].strip()
            or len(contradiction["summary"]) > 4000
        ):
            raise ValueError(f"research evidence contradictions[{index}].summary is invalid")
        contradiction_ids.add(contradiction_id)
    unresolved = artifact["unresolvedQuestions"]
    if (
        not isinstance(unresolved, list)
        or len(unresolved) > 1000
        or any(not isinstance(item, str) or not item.strip() or len(item) > 2000 for item in unresolved)
    ):
        raise ValueError("research evidence unresolvedQuestions is invalid")
    evidence = artifact["evidence"]
    if not isinstance(evidence, list) or not 1 <= len(evidence) <= 1000:
        raise ValueError("research evidence evidence is invalid")
    evidence_ids = set()
    fields = {
        "id",
        "skillIds",
        "routingTags",
        "sourceVersion",
        "researchDate",
        "citationIds",
        "confidence",
        "contradictionIds",
    }
    for index, item in enumerate(evidence):
        if not isinstance(item, dict) or set(item) - fields:
            raise ValueError(f"research evidence evidence[{index}] is invalid")
        evidence_id = _validate_identifier(item.get("id"), f"evidence[{index}].id")
        if evidence_id in evidence_ids:
            raise ValueError("research evidence ids contain duplicates")
        evidence_ids.add(evidence_id)
        _validate_identifier_list(item.get("skillIds"), f"evidence[{index}].skillIds")
        _validate_identifier_list(item.get("routingTags"), f"evidence[{index}].routingTags")
        _validate_identifier_list(item.get("citationIds"), f"evidence[{index}].citationIds", require_nonempty=True)
        referenced_contradictions = _validate_identifier_list(
            item.get("contradictionIds"), f"evidence[{index}].contradictionIds"
        )
        if any(identifier not in contradiction_ids for identifier in referenced_contradictions):
            raise ValueError(
                f"research evidence evidence[{index}].contradictionIds references an unknown contradiction"
            )
        if (
            not isinstance(item.get("sourceVersion"), str)
            or not item["sourceVersion"].strip()
            or len(item["sourceVersion"]) > 256
        ):
            raise ValueError(f"research evidence evidence[{index}].sourceVersion is invalid")
        research_date = item.get("researchDate")
        if not isinstance(research_date, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", research_date):
            raise ValueError(f"research evidence evidence[{index}].researchDate is invalid")
        try:
            datetime.strptime(research_date, "%Y-%m-%d")
        except ValueError:
            raise ValueError(f"research evidence evidence[{index}].researchDate is invalid") from None
        confidence = item.get("confidence")
        if isinstance(confidence, bool) or not isinstance(confidence, (int, float)) or not 0 <= confidence <= 1:
            raise ValueError(f"research evidence evidence[{index}].confidence is invalid")
    return artifact


def evidence_for_skill(skill_id: str, artifact: dict | None, limit: int = 8) -> list[str]:
    if not artifact:
        return []
    selected = []
    for item in artifact.get("evidence", []):
        if not isinstance(item, dict) or not isinstance(item.get("id"), str):
            continue
        skill_ids = item.get("skillIds", [])
        routing_tags = item.get("routingTags", [])
        if (
            skill_id in skill_ids
            or skill_id in routing_tags
            or skill_id.removeprefix("rules/") in routing_tags
            or "all" in routing_tags
        ):
            selected.append(item["id"])
    return sorted(set(selected))[:limit]


def cmd_route(
    prompt: str,
    cwd: str | None = None,
    cache_only: bool = False,
    tool: str = "",
    command: str = "",
    evidence_path: str = "",
    route_pass: str = "initial",
    expected_tenant: str = "",
    expected_environment: str = "",
    offline: bool = False,
) -> dict:
    """
    Return {selected_skills, fingerprint, reasons, total_tokens}.
    Selection order:
      1. Tier-1 always-loaded (priority=1)
      2. Project-fingerprint matches
      3. Session cache (#9)
      4. Phrase triggers (#3)
      5. Pack expansion (#5)
      6. Tool→skills (#6)
      7. Embedding top-K (#1) — only if budget allows
    Then apply tier budget (#4).
    """
    if route_pass not in {"initial", "post-research"}:
        raise ValueError("route_pass must be initial or post-research")
    if route_pass == "post-research" and not evidence_path:
        raise ValueError("post-research routing requires a validated evidence artifact")
    if route_pass == "post-research" and (not expected_tenant or not expected_environment):
        raise ValueError("post-research routing requires expected tenant and environment scope")
    artifact = load_routable_evidence(evidence_path, expected_tenant, expected_environment) if evidence_path else None
    cwd = cwd or os.getcwd()
    with closing(sqlite3.connect(":memory:")) as conn:
        cmd_sync_metadata(quiet=True, snapshot=conn)
        return _route_snapshot(conn, prompt, cwd, cache_only, tool, command, artifact, route_pass, offline)


def _route_snapshot(
    conn: sqlite3.Connection,
    prompt: str,
    cwd: str,
    cache_only: bool,
    tool: str,
    command: str,
    artifact: dict | None,
    route_pass: str,
    offline: bool,
) -> dict:

    # Fingerprint
    fp = cmd_fingerprint(cwd)

    # A supporting topic (logo, UI, translation) does not imply a site build.
    # Use the same snapshot for prompt intent and subsequent phrase routing.
    phrases = {} if cache_only else matching_phrases(prompt, conn)
    triggered = list(phrases)
    named = [] if cache_only else explicit_skills(prompt, conn)
    triggered.extend(named)
    manifest = "rules/website-build-manifest"
    if not cache_only and manifest not in triggered and SITE_REQUEST.search(prompt):
        if conn.execute("SELECT 1 FROM skills WHERE id=?", (manifest,)).fetchone():
            triggered.append(manifest)
    if manifest in triggered:
        fp["is_website_build"] = True
        if "website-build" not in fp["concerns"]:
            fp["concerns"].append("website-build")

    selected: dict[str, str] = {}  # id → reason

    # 1. Tier-1 always
    # Portable priority ranks matches within a task. Only root guidance is global.
    cur = conn.execute("SELECT id FROM skills WHERE priority = 1 AND id NOT GLOB 'skills/*'")
    for (sid,) in cur.fetchall():
        selected[sid] = "tier-1 always"

    # 2. Fingerprint-path matching for tier-2+
    cur = conn.execute("SELECT id, paths FROM skills WHERE priority > 1 AND paths != '[]'")
    for sid, paths_json in cur.fetchall():
        try:
            paths = json.loads(paths_json)
        except json.JSONDecodeError:
            continue
        if path_match(paths, fp):
            selected[sid] = f"path-match {paths}"

    # 3. Session cache
    for sid in recent_skills(session_cache_path(cwd), int(time.time())):
        if sid not in selected and conn.execute("SELECT 1 FROM skills WHERE id=?", (sid,)).fetchone():
            selected[sid] = "session-cache"

    # Reasons by strength — stronger overwrites weaker
    REASON_STRENGTH = {
        "tier-1 always": 100,  # immutable
        "trigger-match": 90,  # explicit user phrase
        "semantic": 80,  # embedding similarity
        "pack:": 70,  # pack membership
        "tool:": 60,  # tool-activated
        "session-cache": 50,  # historical
        "path-match": 10,  # weakest — wildcard match
    }

    def reason_strength(r: str) -> int:
        for prefix, s in REASON_STRENGTH.items():
            if r.startswith(prefix):
                return s
        return 0

    def upgrade_reason(sid: str, new_reason: str) -> None:
        existing = selected.get(sid)
        if existing is None or reason_strength(new_reason) > reason_strength(existing):
            selected[sid] = new_reason

    if not cache_only:
        # 4. Phrase triggers — strong signal, upgrades reason
        for sid in triggered:
            upgrade_reason(sid, "trigger-match")

        # 5a. Pack expansion — when prompt mentions pack name
        prompt_lower = prompt.lower()
        packs = all_packs()
        for pack_name, members in packs.items():
            phrase = r"[-\s]+".join(re.escape(word) for word in pack_name.split("-"))
            if re.search(rf"(?<!\w){phrase}(?!\w)", prompt_lower):
                for m in members:
                    upgrade_reason(m, f"pack:{pack_name}")

        # 5b. Pack auto-expand — when a triggered skill is a pack member,
        #     pull in pack siblings (only for explicit name-packs, not catch-all)
        expandable = {"angular", "ecommerce", "payments", "ai", "testing", "media"}
        if manifest in triggered:
            expandable.add("website-build")
        for sid in list(selected.keys()):
            if not selected[sid].startswith("trigger-match"):
                continue
            for pack_name, members in packs.items():
                if pack_name not in expandable:
                    continue
                if sid in members:
                    for m in members:
                        upgrade_reason(m, f"pack:{pack_name}")

        # 6. Tool routing
        if tool:
            for sid in tool_to_skills(tool, command):
                upgrade_reason(sid, f"tool:{tool}")

        # 7. Embedding top-K — only if we have budget
        embedding_results = []
        if not offline:
            try:
                embedding_results = [(sid, score) for sid, score in embedding_topk(prompt, conn, k=8) if score > 0.35]
                for sid, score in embedding_results:
                    upgrade_reason(sid, f"semantic({score:.2f})")
            except Exception:
                pass
        if not embedding_results:
            for sid, score in lexical_topk(prompt, conn, k=8):
                upgrade_reason(sid, f"lexical-bm25({score:.3f})")

        if artifact:
            for item in artifact.get("evidence", []):
                if not isinstance(item, dict):
                    continue
                routed_ids = set(item.get("skillIds", []))
                for routing_tag in item.get("routingTags", []):
                    routed_ids.add(routing_tag)
                    routed_ids.add(f"rules/{routing_tag}")
                for sid in sorted(routed_ids):
                    if conn.execute("SELECT 1 FROM skills WHERE id=?", (sid,)).fetchone():
                        upgrade_reason(sid, f"research-evidence:{item.get('id', 'unknown')}")

    dependency_errors = []
    pending_dependencies = list(selected)
    while pending_dependencies:
        owner = pending_dependencies.pop()
        row = conn.execute("SELECT depends_on FROM skills WHERE id=?", (owner,)).fetchone()
        if not row:
            continue
        try:
            dependencies = json.loads(row[0])
        except json.JSONDecodeError:
            dependencies = []
        for dependency in dependencies:
            exists = conn.execute("SELECT 1 FROM skills WHERE id=?", (dependency,)).fetchone()
            if not exists:
                dependency_errors.append({"code": "missing-dependency", "owner": owner, "dependency": dependency})
            elif dependency not in selected:
                selected[dependency] = f"dependency:{owner}"
                pending_dependencies.append(dependency)

    # Reserve only on an explicit site manifest trigger. Narrow fixes stay narrow.
    reserved = SITE_RECOVERY if selected.get("rules/website-build-manifest") == "trigger-match" else ()
    final = apply_budget(list(selected.items()), conn, DEFAULT_BUDGET_TOKENS, reserved, named, phrases)
    # A matching mandatory rule retains its tier-1 reason but is still relevant to the hook.
    direct = set(triggered)
    shortlist = sorted(final, key=lambda sid: (sid not in reserved, sid not in named, sid not in direct))[:15]
    final_set = set(final)
    dropped = [sid for sid in selected if sid not in final_set]

    # The hook previews next reads only. The complete dependency and policy plan stays intact.
    explicit = list(dict.fromkeys(sid for sid in named if sid in final_set))
    candidates = [sid for sid in final if sid in direct and sid not in explicit]

    def preview_rank(sid: str) -> tuple[bool, int, bool]:
        words, _ = phrase_specificity(phrases.get(sid, []), "")
        # Keep a specific checkout policy visible beside general site suggestions.
        # Only selected, directly triggered rules compete for unclaimed positions.
        checkout = sid == "rules/payments" and words > 1
        # A concrete workflow outranks generic words such as "UI" or "verify".
        return not checkout, -words, sid.startswith("rules/")

    candidates.sort(key=preview_rank)
    prompt_routes = explicit + candidates[:max(0, 3 - len(explicit))]

    # Expose specific references separately. A deferred ID is never loaded evidence.
    named_rank = {sid: i for i, sid in enumerate(named)}
    deferred = []
    for sid in dropped:
        words, _ = phrase_specificity(phrases.get(sid, []), "")
        if sid in named_rank or words > 1:
            deferred.append((named_rank.get(sid, len(named)), -words, sid))

    # Token total
    if final:
        cur = conn.execute(
            f"SELECT SUM(tokens) FROM skills WHERE id IN ({','.join('?' * len(final))})",
            final,
        )
        total = cur.fetchone()[0] or 0
    else:
        total = 0

    telemetry_path = os.environ.get("AGENT_SKILLS_TELEMETRY_PATH")
    if telemetry_path:
        Path(telemetry_path).parent.mkdir(parents=True, exist_ok=True)
        with Path(telemetry_path).open("a") as telemetry:
            telemetry.write(
                json.dumps(
                    {
                        "at": int(time.time()),
                        "prompt_hash": hashlib.sha256(prompt.encode()).hexdigest(),
                        "selected": final,
                        "dropped": dropped,
                    }
                )
                + "\n"
            )

    return {
        "selected": [
            {"id": sid, "reason": selected[sid], "evidence_ids": evidence_for_skill(sid, artifact)} for sid in final
        ],
        "shortlist": shortlist,
        "prompt_routes": prompt_routes,
        "dropped_for_budget": dropped,
        "deferred_references": [sid for _, _, sid in sorted(deferred)],
        "fingerprint": fp,
        "total_tokens": total,
        "budget": DEFAULT_BUDGET_TOKENS,
        "dependency_errors": dependency_errors,
        "route_pass": route_pass,
        "evidence_artifact_id": artifact.get("artifactId") if artifact else None,
    }


# -----------------------------------------------------------------------------
# Track skill usage (#9)
# -----------------------------------------------------------------------------
def cmd_track(skill_id: str, cwd: str | None = None) -> None:
    cwd = cwd or os.getcwd()
    p = session_cache_path(cwd)
    p.parent.mkdir(parents=True, exist_ok=True)
    if not skill_id.strip() or not skill_id.isprintable():
        raise ValueError("invalid skill ID")
    # Serialize the whole read/merge/replace operation across hook processes.
    with closing(sqlite3.connect(p.parent / "session-writer.sqlite", timeout=5)) as writer:
        writer.execute("BEGIN IMMEDIATE")
        now = int(time.time())
        active = recent_skills(p, now)
        if skill_id not in active:
            active.append(skill_id)
        tmp = tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=p.parent, delete=False)
        pending = Path(tmp.name)
        try:
            with tmp:
                json.dump({"active": active, "updated_at": now}, tmp, indent=2)
            os.replace(pending, p)
        finally:
            pending.unlink(missing_ok=True)


# -----------------------------------------------------------------------------
# CLI dispatch
# -----------------------------------------------------------------------------
def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print(__doc__, file=sys.stderr)
        return 1
    cmd = argv[1]
    if cmd in {"rebuild-index", "sync-metadata", "check-index"} and len(argv) != 2:
        raise ValueError(f"{cmd} does not accept options")
    if cmd == "rebuild-index":
        cmd_rebuild_index()
        return 0
    if cmd == "check-index":
        try:
            print(json.dumps(check_index()))
            return 0
        except (OSError, sqlite3.Error, ValueError, KeyError) as error:
            known = {"index integrity", "index source mismatch", "index row mismatch"}
            print(json.dumps({"error": str(error) if str(error) in known else "unavailable"}))
            return 1
    if cmd == "sync-metadata":
        cmd_sync_metadata()
        return 0
    if cmd == "fingerprint":
        cwd = argv[2] if len(argv) > 2 else None
        print(json.dumps(cmd_fingerprint(cwd), indent=2))
        return 0
    if cmd == "route":
        prompt = argv[2] if len(argv) > 2 else ""
        if prompt == "--prompt-stdin":
            prompt = sys.stdin.read(65_537)
        if len(prompt) > 65_536:
            raise ValueError("routing prompt exceeds 65536 characters")
        options = {
            "--cwd": "cwd",
            "--tool": "tool",
            "--command": "command",
            "--evidence": "evidence_path",
            "--pass": "route_pass",
            "--tenant": "expected_tenant",
            "--environment": "expected_environment",
        }
        if len(argv) < 3 or argv[2] in options or argv[2] == "--offline":
            raise ValueError("route requires a prompt before options or --prompt-stdin")
        args = iter(argv[3:])
        kwargs = {}
        for flag in args:
            if flag == "--offline" and "offline" not in kwargs:
                kwargs["offline"] = True
                continue
            if flag not in options or options[flag] in kwargs:
                raise ValueError("unknown or repeated routing option")
            value = next(args, None)
            if value is None or value == "--offline" or value in options:
                raise ValueError(f"{flag} requires a value")
            kwargs[options[flag]] = value
        result = cmd_route(prompt, **kwargs)
        print(json.dumps(result, indent=2))
        return 0
    if cmd == "track":
        if len(argv) < 3:
            print("usage: track <skill_id> [--cwd PATH]", file=sys.stderr)
            return 1
        if len(argv) not in (3, 5) or argv[2].startswith("--"):
            raise ValueError("track requires a skill ID and optional --cwd PATH")
        cwd = None
        if len(argv) == 5:
            if argv[3] != "--cwd" or not argv[4].strip() or argv[4].startswith("--"):
                raise ValueError("track requires --cwd PATH")
            cwd = argv[4]
        cmd_track(argv[2], cwd)
        return 0
    print(f"unknown command: {cmd}", file=sys.stderr)
    print(__doc__, file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
