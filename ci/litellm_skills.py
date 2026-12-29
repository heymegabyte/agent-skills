"""Publish reviewed skill bundles from the current checkout to the private LiteLLM store."""

import hashlib
import io
import json
import os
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
    if p.is_absolute() or "\\" in path or any(part.startswith(".") for part in p.parts) or p.suffix not in EXTENSIONS:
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


def bundles():
    tracked = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")
    roots = sorted(
        Path(p).parent for p in tracked if p.endswith("/SKILL.md") and not p.startswith((".agents/", ".claude/"))
    )
    seen = set()
    for root in roots:
        files = {}
        for f in tracked:
            if not f.startswith(str(root) + "/"):
                continue
            path = Path(f)
            if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()):
                raise ValueError(f"Not a regular bundled file: {path}")
            if any(other != root and other.is_relative_to(root) and path.is_relative_to(other) for other in roots):
                continue
            rel = str(path.relative_to(root))
            validate(rel)
            files[rel] = path.read_bytes()
        text = files["SKILL.md"].decode()
        name = re.search(r"^name:\s*(.+)$", text, re.M)[1].strip().strip("\"'")
        if root.as_posix() == "openclaw-integration/skills/tri-harness-deepseek-ollama-routing":
            name = "openclaw-" + name
            text = re.sub(r"^name:.*$", "name: " + name, text, count=1, flags=re.M)
            files["SKILL.md"] = text.encode()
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
    return {s["display_title"]: s["id"] for s in page["data"] if (s.get("display_title") or "").startswith(PREFIX)}


def main(mode):
    if mode not in ("check", "apply"):
        raise ValueError("Use check or apply")
    items = list(bundles())
    if not items:
        raise RuntimeError("Empty source catalog")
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
        current = inventory()
        if not expected <= current.keys():
            raise RuntimeError("Incomplete LiteLLM readback")
        for title in old.keys() - expected:
            if re.fullmatch(r"heymegabyte/[a-z0-9-]+@[a-f0-9]{20}", title) and title.split("@")[0] in {
                t.split("@")[0] for t in expected
            }:
                api("/" + old[title], ["-X", "DELETE"])
        if not expected <= inventory().keys():
            raise RuntimeError("Missing skills after reconciliation")
    print(mode, len(expected), "skills,", len(expected - old.keys()), "new or changed")


if __name__ == "__main__":
    main(sys.argv[1])
