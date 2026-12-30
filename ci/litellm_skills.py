"""Publish reviewed skill bundles from the current checkout to the private LiteLLM store."""

import hashlib
import io
import json
import os
import posixpath
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

URL = "https://llm.megabyte.space/v1/skills"
PROVIDER = "?custom_llm_provider=litellm_proxy"
PREFIX = "heymegabyte/"
EXTENSIONS = {
    ".md",
    ".txt",
    ".json",
    ".py",
    ".ts",
    ".js",
    ".mjs",
    ".sh",
    ".yaml",
    ".yml",
    ".toml",
    ".css",
    ".html",
    ".svg",
    ".png",
    ".webp",
    ".jpg",
}


def validate(path):
    p = PurePosixPath(path)
    if not path or str(p) != path or p.is_absolute() or "\\" in path or any(part.startswith(".") for part in p.parts) or p.suffix not in EXTENSIONS:
        raise ValueError(f"Review unsupported skill file {path}")


def archive(files):
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as out:
        for name, content in sorted(files.items()):
            validate(name)
            info = zipfile.ZipInfo(name)
            info.external_attr = (0o100755 if name.endswith((".sh", ".py")) else 0o100644) << 16
            out.writestr(info, content)
    return data.getvalue()


# These are deliberately outside the client plugin. Any further exception needs review.
PRIVATE_ONLY = {
    ".devin/skills/emdash": "emdash",
    "openclaw-integration/skills/tri-harness-deepseek-ollama-routing":
        "openclaw-tri-harness-deepseek-ollama-routing",
}
FENCE = re.compile(r"^\s*(`{3,}|~{3,})(.*)$")
LINK = re.compile(r"\]\(([^)\s]+)\)")


def destinations(text, resolve):
    """Rewrite inline relative links, preserving examples, anchors and remote URLs."""
    lines = []
    fence = None

    def link(match):
        path, sep, fragment = match[1].partition("#")
        if not path or path.startswith(("/", "mailto:", "https:", "http:", "data:")):
            return match[0]
        return "](" + resolve(path) + sep + fragment + ")"

    for line in text.splitlines(keepends=True):
        marker = FENCE.match(line)
        if marker and not fence:
            fence = marker[1]
        elif fence:
            if marker and marker[1].startswith(fence) and not marker[2].strip():
                fence = None
        else:
            line = LINK.sub(link, line)
        lines.append(line)
    return "".join(lines)


def read_source(path):
    # The checkout supplies data only. Never follow a symlink, including in a parent.
    p = Path(path)
    if p.resolve() != Path.cwd() / p or not p.is_file():
        raise ValueError(f"Not a regular bundled file: {path}")
    return p.read_bytes()


def close_links(root, initial, tracked):
    """Walk the tracked dependency graph once. No fetches or code from dependencies."""
    mapped = {key: key[len(root) + 1:] for key in initial}
    pending = sorted(initial)
    output = {}
    while pending:
        key = pending.pop()
        dest = mapped[key]
        validate(dest)
        if dest in output:
            raise ValueError(f"Bundled path collision: {dest}")
        content = read_source(key)

        def resolve(path):
            source = posixpath.normpath(posixpath.join(posixpath.dirname(key), path))
            if source == "agents" and source not in tracked and any(f.startswith("agents/") for f in tracked):
                index = "references/shared/agent-directory.md"
                output[index] = ("# Agent directory\n\n" + "".join(
                    "- " + f + "\n" for f in sorted(tracked) if f.startswith("agents/") and f.endswith(".md")
                )).encode()
                target = index
            else:
                if source not in tracked:
                    raise ValueError(f"Unresolved link from {key} to {source}")
                if source not in mapped:
                    # Do not create additional entry points or executable imports.
                    target = "references/shared/" + source
                    if target.endswith("/SKILL.md"):
                        target = target[:-8] + "guide.md"
                    if not target.endswith((".md", ".txt", ".json")):
                        if Path(source).suffix not in EXTENSIONS | {".cjs"}:
                            raise ValueError(f"Review external dependency {source}")
                        target += ".txt"
                    validate(target)
                    mapped[source] = target
                    pending.append(source)
                target = mapped[source]
            return posixpath.relpath(target, posixpath.dirname(dest) or ".")

        if key.endswith(".md"):
            content = destinations(content.decode(), resolve).encode()
        output[dest] = content
    return output


def catalog(tracked, clients):
    roots = {p[:-9] for p in tracked if p.endswith("/SKILL.md")
             and not p.startswith((".agents/", ".claude/"))}
    selected = {p.removeprefix("./") for p in clients}
    if len(clients) != len(selected) or len(selected) != 58 or selected.intersection(PRIVATE_ONLY):
        raise ValueError("Expected 58 distinct client skills and two private variants")
    delta = roots ^ (selected | PRIVATE_ONLY.keys())
    if delta:
        raise ValueError("Review changed skill inventory: " + ", ".join(sorted(delta)))
    return sorted(roots)


def bundles():
    tracked = set(subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")) - {""}
    clients = json.loads(read_source(".claude-plugin/plugin.json"))["skills"]
    roots = catalog(tracked, clients)
    seen = set()
    for root in roots:
        prefix = root + "/"
        nested = tuple(other + "/" for other in roots if other.startswith(prefix))
        files = close_links(root, [f for f in tracked if f.startswith(prefix) and not f.startswith(nested)], tracked)
        text = files["SKILL.md"].decode()
        name = re.search(r"^name:\s*(.+)$", text, re.M)[1].strip().strip("\"'")
        if root in PRIVATE_ONLY:
            if root.startswith("openclaw-integration/"):
                name = "openclaw-" + name
                files["SKILL.md"] = re.sub(r"^name:.*$", "name: " + name, text, count=1, flags=re.M).encode()
            if PRIVATE_ONLY[root] != name:
                raise ValueError(f"Review private variant {name}")
        if not re.fullmatch("[a-z0-9][a-z0-9-]{0,63}", name) or name in seen:
            raise ValueError(f"Invalid or duplicate name {name}")
        seen.add(name)
        yield name, files


def api(path="", args=()):
    key = os.environ["LITELLM_API_KEY"].strip()
    if not re.fullmatch(r"sk-[A-Za-z0-9_-]+", key):
        raise ValueError("Invalid publisher key")
    cmd = ["curl", "-q", "-fsS", "--max-time", "60", "--config", "-", *args, URL + path + PROVIDER + "&limit=1000"]
    raw = subprocess.check_output(cmd, input=f'header = "Authorization: Bearer {key}"\n'.encode())
    return json.loads(raw)


def inventory():
    page = api()
    if page.get("has_more"):
        raise RuntimeError("Refusing to sync an incomplete inventory")
    result = {}
    for item in page["data"]:
        title = item.get("display_title") or ""
        if not title.startswith(PREFIX):
            continue
        if title in result or item["id"] in result.values():
            raise RuntimeError("Ambiguous private skill inventory")
        result[title] = item["id"]
    return result


def manifest(items):
    entries = {}
    for name, files in items:
        digest = hashlib.sha256(archive(files)).hexdigest()
        title = PREFIX + name + "@" + digest[:20]
        entries[title] = {
            "archive": digest,
            "files": {k: hashlib.sha256(v).hexdigest() for k, v in sorted(files.items())},
            "client": name not in PRIVATE_ONLY.values(),
        }
    return {"publisher": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), "entries": entries}


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def reconcile(release, current):
    if not release["entries"].keys() <= current.keys():
        raise RuntimeError("Incomplete LiteLLM inventory")
    # List/get responses differ by version. Do not equate a title match with byte verification.
    checked = 0
    for title, entry in release["entries"].items():
        skill_id = current[title]
        if not re.fullmatch("[A-Za-z0-9_-]+", skill_id):
            raise RuntimeError("Unexpected skill identifier")
        remote = api("/" + skill_id)
        if remote.get("id") != skill_id or remote.get("display_title") != title:
            raise RuntimeError("Hosted identity mismatch")
        if remote.get("instructions") is not None:
            if hashlib.sha256(remote["instructions"].encode()).hexdigest() != entry["files"]["SKILL.md"]:
                raise RuntimeError("Hosted instructions differ: " + title)
            checked += 1
    return {"titles": len(release["entries"]), "instructions_verified": checked,
            "archives_verified": 0, "previous_versions_preserved": True}


def verify_receipt(release, approved_revision, published_revision, approved_digest, downloads):
    if not re.fullmatch("[0-9a-f]{40}", approved_revision) or published_revision != approved_revision:
        raise RuntimeError("Private receipt is stale or missing")
    if fingerprint(release) != approved_digest:
        raise RuntimeError("Publisher or catalog differs from the reviewed build")
    for title, entry in release["entries"].items():
        path = downloads / (title.removeprefix(PREFIX) + ".zip")
        if not path.is_file() or path.is_symlink():
            raise RuntimeError("Missing independent archive: " + title)
        with zipfile.ZipFile(path) as z:
            if len(set(z.namelist())) != len(z.namelist()) or set(z.namelist()) != entry["files"].keys():
                raise RuntimeError("Unexpected hosted archive entries: " + title)
            for f, expected in entry["files"].items():
                if hashlib.sha256(z.read(f)).hexdigest() != expected:
                    raise RuntimeError("Hosted file mismatch: " + title + "/" + f)
    return len(release["entries"])


def main(mode, *args):
    if mode not in ("check", "apply", "manifest", "verify", "inventory"):
        raise ValueError("Use check, manifest, verify, inventory or apply")
    items = list(bundles())
    if not items:
        raise RuntimeError("Empty source catalog")
    release = manifest(items)
    if mode == "manifest":
        print(json.dumps(release, sort_keys=True))
        return
    if mode == "verify":
        revision, receipt, digest, downloads = args
        count = verify_receipt(release, revision, Path(receipt).read_text().strip(), digest, Path(downloads))
        print("Verified independent downloads for", count, "skills")
        return
    if args:
        raise ValueError("Unexpected command arguments")
    print("Skill publication manifest SHA256", fingerprint(release), flush=True)
    if mode == "inventory":
        print(json.dumps(reconcile(release, inventory())))
        return
    if mode == "apply" and os.environ.get("APPROVED_SKILL_MANIFEST") != fingerprint(release):
        raise RuntimeError("Provide the manifest digest from the approved push run before publication")
    old = inventory() if mode == "apply" else {}
    expected = set()
    with tempfile.TemporaryDirectory() as tmp:
        for name, files in items:
            blob = archive(files)
            title = PREFIX + name + "@" + hashlib.sha256(blob).hexdigest()[:20]
            expected.add(title)
            if title in old or mode == "check":
                continue
            path = Path(tmp) / (name + ".zip")
            path.write_bytes(blob)
            doc = files["SKILL.md"].decode()
            desc = re.search(r"^description:[ \t]*(.*)$", doc, re.M)
            path.with_suffix(".md").write_bytes(files["SKILL.md"])
            result = api(
                args=[
                    "--form-string",
                    "display_title=" + title,
                    "--form-string",
                    "description=" + (desc[1][:900] if desc else name),
                    "-F",
                    "instructions=<" + str(path.with_suffix(".md")),
                    "-F",
                    "files[]=@" + str(path) + ";type=application/zip",
                ]
            )
            if result.get("display_title") != title:
                raise RuntimeError("Upload readback failed for " + name)
            print("Uploaded", name, flush=True)
    if mode == "apply":
        # Keep the previous working copy, even if the proxy reports all replacement titles.
        print(json.dumps(reconcile(release, inventory())))
    print(mode, len(expected), "skills,", len(expected - old.keys()), "new or changed")


if __name__ == "__main__":
    main(*sys.argv[1:])
