#!/usr/bin/env python3
"""Publish a bounded corpus of approved Git docs as an exact XERJ generation."""

import argparse
import fcntl
import json
import os
import re
import subprocess
import tempfile
from hashlib import sha256
from http.client import HTTPConnection, HTTPException
from pathlib import Path, PurePosixPath

DOC_EXTENSIONS = {".md", ".mdx", ".rst", ".adoc"}
EXCLUDED = {"build", "dist", "coverage", "node_modules", "secrets", "credentials", "vendor"}
MAX_FILES = 100
MAX_FILE_BYTES = 65536
INDEX_SCHEMA = 3
LITERAL = re.compile(
    r"(?<![A-Za-z0-9_-])(--[a-zA-Z][a-zA-Z0-9_-]{1,78}|"
    r"[A-Z][A-Z0-9]*_[A-Z0-9_]{2,78}|[A-Z]{2,10}[0-9]{2,10})(?![A-Za-z0-9_-])"
    r"|`([A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)+)`"
)
SECRET_MARKER = re.compile(
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}"
    r"|\b(?:sk_live_|xox[baprs]-)[A-Za-z0-9-]{16,}|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"
)


def git(workspace, *args):
    return subprocess.check_output(
        ["git", "--no-replace-objects", "--literal-pathspecs", "-C", str(workspace), *args],
        env={name: value for name, value in os.environ.items() if not name.startswith("GIT_")},
        timeout=15,
        stderr=subprocess.DEVNULL,
    )


def approved_path(name):
    path = PurePosixPath(name)
    if path.is_absolute() or any(part.startswith(".") or part.lower() in EXCLUDED for part in path.parts):
        return False
    stem_words = set(re.split(r"[^a-z]+", path.stem.lower()))
    return path.suffix.lower() in DOC_EXTENSIONS and not stem_words & {"secret", "secrets", "credential", "credentials"}


def snapshot(workspace, paths):
    revision = git(workspace, "rev-parse", "HEAD").decode().strip()
    entries = git(workspace, "ls-tree", "-r", "-z", revision, "--", *paths)
    records = []
    for item in entries.rstrip(b"\0").split(b"\0"):
        if not item:
            continue
        meta, raw_path = item.split(b"\t", 1)
        mode, kind, blob = meta.split()
        path = raw_path.decode()
        if mode not in (b"100644", b"100755") or kind != b"blob" or not approved_path(path):
            continue
        if len(records) == MAX_FILES or int(git(workspace, "cat-file", "-s", blob.decode())) > MAX_FILE_BYTES:
            raise ValueError("approved corpus exceeds its file-count or per-file size limit")
        text = git(workspace, "cat-file", "blob", blob.decode()).decode()
        if SECRET_MARKER.search(text):
            raise ValueError("approved corpus contains a credential-like value")
        literals = sorted({match[0] or match[1] for match in LITERAL.findall(text) if len(match[0] or match[1]) <= 80})
        records.append({"path": path, "text": text, "literals": literals[:256]})
    return revision, records


def unique_fields(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate JSON key in XERJ response")
    return result


def complete(result):
    shards = result.get("_shards", {"failed": 0})
    return (
        "error" not in result
        and result.get("timed_out", False) is False
        and result.get("terminated_early", False) is False
        and isinstance(shards, dict)
        and type(shards.get("failed")) is int
        and shards["failed"] == 0
    )


def call(port, method, path, body=None, content_type="application/json"):
    connection = HTTPConnection("127.0.0.1", port, timeout=12)
    try:
        connection.request(method, path, body, {"Content-Type": content_type})
        response = connection.getresponse()
        raw = response.read(1048577)
        if len(raw) > 1048576:
            raise ValueError("XERJ response exceeded its verification limit")
        result = json.loads(raw, object_pairs_hook=unique_fields) if raw else {}
        json.dumps(result, allow_nan=False, ensure_ascii=False).encode("utf-8")
        if not isinstance(result, dict):
            raise ValueError("XERJ returned a non-object response")
        return response.status, result
    finally:
        connection.close()


def stage(port, index, records):
    status, initial = call(port, "GET", f"/{index}/_count")
    if status == 404:
        mapping = {
            "mappings": {
                "properties": {
                    "text": {"type": "text"},
                    "path": {"type": "keyword"},
                    "literals": {"type": "keyword"},
                }
            }
        }
        status, created = call(port, "PUT", f"/{index}", json.dumps(mapping))
        if status not in (200, 201) or not complete(created) or created.get("acknowledged", True) is not True:
            raise ValueError(f"XERJ index creation returned HTTP {status}")
    elif status != 200 or not complete(initial):
        raise ValueError(f"XERJ generation check returned HTTP {status}")

    if records:
        lines = []
        expected = []
        for record in records:
            identifier = sha256(record["path"].encode()).hexdigest()
            expected.append(identifier)
            lines.extend((json.dumps({"index": {"_id": identifier}}), json.dumps(record)))
        status, result = call(
            port,
            "POST",
            f"/{index}/_bulk?refresh=true",
            "\n".join(lines) + "\n",
            "application/x-ndjson",
        )
        items = result.get("items")
        if (
            status != 200
            or not complete(result)
            or result.get("errors") is not False
            or not isinstance(items, list)
            or len(items) != len(expected)
        ):
            raise ValueError("XERJ did not acknowledge the complete document batch")
        for identifier, item in zip(expected, items, strict=True):
            action = item.get("index") if isinstance(item, dict) else None
            if (
                not isinstance(action, dict)
                or len(item) != 1
                or action.get("_id") != identifier
                or action.get("_index") != index
                or type(action.get("status")) is not int
                or action["status"] not in (200, 201)
                or not complete(action)
            ):
                raise ValueError("XERJ did not acknowledge the complete document batch")
    status, result = call(port, "GET", f"/{index}/_count")
    if status != 200 or not complete(result) or type(result.get("count")) is not int or result["count"] != len(records):
        raise ValueError("XERJ generation count did not match the approved corpus")


def publish(receipt, report):
    with tempfile.NamedTemporaryFile(dir=receipt.parent, mode="w", delete=False) as stream:
        candidate = Path(stream.name)
        try:
            json.dump(report, stream)
            stream.flush()
            os.fsync(stream.fileno())
            os.replace(candidate, receipt)
        finally:
            candidate.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--prefix", required=True)
    parser.add_argument("--receipt", type=Path, required=True)
    parser.add_argument("path", nargs="+", help="Approved literal repository-relative document paths")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535 or not re.fullmatch(r"[a-z][a-z0-9-]{0,25}", args.prefix):
        parser.error("provide a valid loopback port and a lowercase corpus prefix of at most 26 characters")
    if any(
        PurePosixPath(path).is_absolute()
        or not PurePosixPath(path).parts
        or any(part.startswith(".") for part in PurePosixPath(path).parts)
        for path in args.path
    ):
        parser.error("provide specific repository-relative paths")
    try:
        lock = args.receipt.with_name(args.receipt.name + ".lock")
        with os.fdopen(os.open(lock, os.O_CREAT | os.O_NOFOLLOW | os.O_WRONLY, 0o600), "w") as stream:
            fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
            workspace = args.workspace.resolve()
            revision, records = snapshot(workspace, args.path)
            identity = json.dumps(
                {
                    "workspace": str(workspace),
                    "corpus": sha256(json.dumps(records, sort_keys=True).encode()).hexdigest(),
                    "schema": INDEX_SCHEMA,
                    "revision": revision,
                    "paths": sorted(set(args.path)),
                },
                sort_keys=True,
            )
            index = f"{args.prefix}-{sha256(identity.encode()).hexdigest()[:24]}"
            report = {
                "index": index,
                "revision": revision,
                "documents": len(records),
                "workspace": str(workspace),
                "paths": sorted(set(args.path)),
                "port": args.port,
            }
            # The query client reads at most 8192 bytes from a receipt.
            if len(json.dumps(report).encode()) > 8192:
                raise ValueError("XERJ receipt exceeds the query client size limit")
            stage(args.port, index, records)
            if (
                args.workspace.resolve() != workspace
                or git(workspace, "rev-parse", "HEAD").decode().strip() != revision
            ):
                raise ValueError("source revision or workspace changed during refresh")
            publish(args.receipt, report)
        print(json.dumps(report))
    except (OSError, HTTPException, ValueError, RecursionError, subprocess.SubprocessError) as error:
        parser.exit(1, f"XERJ refresh failed: {error}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
