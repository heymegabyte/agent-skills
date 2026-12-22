#!/usr/bin/env python3
"""Query one explicitly named index or facts namespace on a local XERJ node."""

import argparse
import json
import math
import os
import re
import stat
import subprocess
import sys
from hashlib import sha256
from http.client import HTTPConnection, HTTPException
from pathlib import Path


def decode(raw):
    def unique(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("duplicate JSON key")
        return result

    value = json.loads(raw, object_pairs_hook=unique)
    # Reject non-finite numbers, including overflowing JSON exponents.
    json.dumps(value, allow_nan=False, ensure_ascii=False).encode("utf-8")
    return value


def valid_vector(vector):
    return (
        isinstance(vector, list)
        and 1 <= len(vector) <= 4096
        and all(type(value) in (int, float) and math.isfinite(value) for value in vector)
    )


def valid_text(text, limit):
    return (
        isinstance(text, str) and bool(text.strip()) and len(text) <= limit and not re.search(r"[\ud800-\udfff]", text)
    )


def build_query(mode, scope, text, vector, limit, *, subject=None, relation=None, revision=None, literals=None):
    if not re.fullmatch(r"[a-z][a-z0-9_-]{0,62}", scope):
        raise ValueError("provide one exact index or namespace name")
    if not 1 <= limit <= 10:
        raise ValueError("limit must be between 1 and 10")
    if literals is not None and (
        mode not in ("keyword", "hybrid")
        or not isinstance(literals, list)
        or not 1 <= len(literals) <= 8
        or any(not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_.:-]{1,80}", value) for value in literals)
    ):
        raise ValueError("provide one to eight exact literals for keyword or hybrid search")
    facts_mode = mode in ("facts", "lookup")
    if revision is not None and (not facts_mode or type(revision) is not int or revision < 1):
        raise ValueError("revision must be a positive integer for a facts query")
    revision_arg = {} if revision is None else {"revision": revision}
    if mode == "lookup":
        if any(not valid_text(value, 200) for value in (subject, relation)):
            raise ValueError("provide a subject and relation of up to 200 characters each")
        return f"/_facts/{scope}/_lookup", {"subject": subject, "relation": relation, **revision_arg}
    if (mode != "vector" or text is not None) and not valid_text(text, 500):
        raise ValueError("provide a query of up to 500 characters")
    if mode == "facts":
        return f"/_facts/{scope}/_ask", {"question": text, **revision_arg}
    term = {"match": {"text": text}}
    if literals:
        term = {
            "bool": {
                "should": [
                    term,
                    *[{"term": {"literals": {"value": value, "boost": 4}}} for value in sorted(set(literals))],
                ],
                "minimum_should_match": 1,
            }
        }
    if mode in ("vector", "hybrid"):
        if not valid_vector(vector):
            raise ValueError("provide a finite numeric query vector")
        knn = {"knn": {"field": "vec", "query_vector": vector, "k": limit}}
    if mode == "keyword":
        query = term
    elif mode == "vector":
        query = knn
    else:
        query = {
            "hybrid": {
                "queries": [{"query": term, "weight": 2 if literals else 1}, {"query": knn, "weight": 1}],
                "fusion": "rrf",
            }
        }
    fields = ["text", "path", "literals"] if literals else ["text", "path"]
    return f"/{scope}/_search", {"query": query, "size": limit, "_source": fields}


def local_query(port, path, payload):
    timeout = 30 if path.endswith("/_ask") else 12
    connection = HTTPConnection("127.0.0.1", port, timeout=timeout)
    try:
        connection.request("POST", path, json.dumps(payload), {"Content-Type": "application/json"})
        response = connection.getresponse()
        if response.status != 200:
            return None, f"XERJ returned HTTP {response.status}"
        raw = response.read(262145)
        if len(raw) > 262144:
            return None, "XERJ response exceeded the evidence limit"
        result = decode(raw)
        if path.endswith("/_lookup"):
            key, expected_type = "status", str
        elif path.endswith("/_ask"):
            key, expected_type = "final_status", str
        else:
            key, expected_type = "hits", dict
        if not isinstance(result, dict) or not isinstance(result.get(key), expected_type):
            return None, "XERJ returned an unexpected query response"
        if "local_evidence" in result or "error" in result:
            return None, "XERJ returned reserved metadata or an error"
        if key == "hits":
            hits = result["hits"].get("hits")
            shards = result.get("_shards", {})
            if (
                result.get("timed_out", False) is not False
                or not isinstance(hits, list)
                or not isinstance(shards, dict)
                or shards.get("failed", 0) != 0
                or len(hits) > payload.get("size", 10)
                or any(
                    not isinstance(hit, dict) or not isinstance(hit.get("_source"), dict) or "snippet" in hit
                    for hit in hits
                )
            ):
                return None, "XERJ returned incomplete search results"
        return result, None
    except TimeoutError:
        return None, "XERJ query timed out"
    except (OSError, HTTPException):
        return None, "Local XERJ endpoint is unreachable"
    except (ValueError, RecursionError):
        return None, "XERJ returned an unreadable response"
    finally:
        connection.close()


def embedding_contract(path, scope):
    with path.open("rb") as source:
        raw = source.read(4097)
    if len(raw) > 4096:
        raise ValueError("RTX vector contract exceeds its size limit")
    contract = decode(raw)
    if (
        not isinstance(contract, dict)
        or contract.get("index") != scope
        or not valid_text(contract.get("model"), 256)
        or type(contract.get("dimensions")) is not int
        or not 1 <= contract["dimensions"] <= 4096
    ):
        raise ValueError("RTX vector contract does not bind the selected index, model and dimensions")
    return contract


def managed_vector(host, workspace, text, contract):
    helper = Path(__file__).with_name("rtx-helper.py")
    output = subprocess.run(
        [
            sys.executable,
            str(helper),
            "embed",
            "--work-class",
            "throughput-safe",
            "--host",
            host,
            "--fallback",
            "cloud_or_cpu",
            "--workspace",
            str(workspace),
        ],
        input=json.dumps({"text": f"search_query: {text}"}),
        capture_output=True,
        text=True,
        check=False,
        timeout=80,
    )
    if output.returncode:
        print(output.stdout, end="")
        print(output.stderr, end="", file=sys.stderr)
        return None, output.returncode
    result = decode(output.stdout)
    if (
        not isinstance(result, dict)
        or result.get("model") != contract["model"]
        or not valid_vector(result.get("embedding"))
        or len(result["embedding"]) != contract["dimensions"]
    ):
        raise ValueError("RTX result does not match the corpus embedding model and dimensions")
    return result["embedding"], 0


def literal_match(text, token):
    """Use the same case and identifier boundaries for evidence and excerpts."""
    return re.search(rf"(?<![A-Za-z0-9_.:-]){re.escape(token)}(?![A-Za-z0-9_-]|[.:-][A-Za-z0-9_-])", text)


def local_evidence(result, literals):
    """Return the source path of a hit containing every requested exact literal."""
    hits = result["hits"].get("hits")
    if not isinstance(hits, list):
        return None
    paths = [
        hit["_source"].get("path") for hit in hits if isinstance(hit, dict) and isinstance(hit.get("_source"), dict)
    ]
    for hit in hits:
        source = hit.get("_source") if isinstance(hit, dict) else None
        if not isinstance(source, dict):
            continue
        path, text, indexed = source.get("path"), source.get("text"), source.get("literals")
        if not isinstance(path, str) or not path.strip() or not isinstance(text, str) or not isinstance(indexed, list):
            continue
        if paths.count(path) == 1 and all(token in indexed and literal_match(text, token) for token in literals):
            return path
    return None


def limit_search_presentation(result, limit, snippet_chars, query, literals):
    matches = result["hits"].get("hits")
    if not isinstance(matches, list):
        return
    result["hits"]["hits"] = matches[:limit]
    terms = literals or re.findall(r"[A-Za-z0-9_]{3,}", query or "")[:8]
    for hit in result["hits"]["hits"]:
        source = hit.get("_source") if isinstance(hit, dict) else None
        text = source.get("text") if isinstance(source, dict) else None
        if not isinstance(text, str) or len(text) <= snippet_chars:
            continue
        exact = next((match for token in literals or () if (match := literal_match(text, token))), None)
        if exact:
            anchor = exact.start()
            context = min(snippet_chars // 4, snippet_chars - len(exact.group()))
        else:
            anchor = next(
                (match.start() for term in terms if (match := re.search(re.escape(term), text, re.IGNORECASE))), 0
            )
            context = snippet_chars // 4
        start = min(max(0, anchor - context), len(text) - snippet_chars)
        end = start + snippet_chars
        source["text"] = text[start:end]
        hit["snippet"] = {"start": start, "end": end, "source_characters": len(text), "truncated": True}


def git_env():
    # A CLI launched by a hook may otherwise inspect a different repository or index.
    return {name: value for name, value in os.environ.items() if not name.startswith("GIT_")}


def check_receipt(path, workspace, port):
    try:
        with path.open("rb") as stream:
            raw = stream.read(8193)
        receipt = decode(raw)
        if len(raw) > 8192 or not isinstance(receipt, dict):
            raise ValueError("invalid receipt")
        index, revision, paths = receipt["index"], receipt["revision"], receipt["paths"]
        if (
            not isinstance(index, str)
            or not re.fullmatch(r"[a-z][a-z0-9_-]{0,62}", index)
            or not isinstance(revision, str)
            or not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", revision)
            or not isinstance(paths, list)
            or not paths
            or any(
                not isinstance(item, str)
                or not Path(item).parts
                or Path(item).is_absolute()
                or any(part.startswith(".") for part in Path(item).parts)
                for item in paths
            )
            or receipt["workspace"] != str(workspace.resolve())
            or type(receipt["port"]) is not int
            or receipt["port"] != port
        ):
            raise ValueError("invalid receipt binding")
    except (KeyError, OSError, ValueError, RecursionError):
        return None, "XERJ index receipt is unavailable or does not bind this workspace and endpoint"
    git = ["git", "--no-replace-objects", "--literal-pathspecs", "-C", str(workspace)]
    try:
        head = subprocess.check_output(
            [*git, "rev-parse", "HEAD"],
            stderr=subprocess.DEVNULL,
            timeout=5,
            text=True,
            env=git_env(),
        ).strip()
        if head != revision:
            return None, "XERJ index is stale because the checkout revision changed"
        dirty = subprocess.run(
            [*git, "diff", "--quiet", "HEAD", "--", *paths],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=5,
            check=False,
            env=git_env(),
        ).returncode
        if dirty == 1:
            return None, "XERJ index is stale because tracked corpus files changed"
        if dirty:
            raise ValueError("git diff failed")
    except (OSError, ValueError, subprocess.SubprocessError):
        return None, "XERJ index freshness could not be verified"
    return receipt, None


def verify_source(workspace, receipt, result, evidence_path):
    """Check indexed text byte for byte against a scoped, regular checkout file."""
    path = Path(evidence_path)
    if (
        path.is_absolute()
        or not path.parts
        or any(part.startswith(".") for part in path.parts)
        or not any(path.is_relative_to(Path(approved)) for approved in receipt["paths"])
    ):
        return None
    sources = [
        hit["_source"]
        for hit in result["hits"]["hits"]
        if isinstance(hit, dict)
        and isinstance(hit.get("_source"), dict)
        and hit["_source"].get("path") == evidence_path
    ]
    if len(sources) != 1:
        return None
    text = sources[0].get("text")
    if not isinstance(text, str):
        return None
    try:
        directory = os.open(workspace.resolve(), os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            for part in path.parts[:-1]:
                child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=directory)
                os.close(directory)
                directory = child
            descriptor = os.open(path.name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
            with os.fdopen(descriptor, "rb") as file:
                if not stat.S_ISREG(os.fstat(file.fileno()).st_mode):
                    return None
                raw = file.read(65537)
        finally:
            os.close(directory)
        if len(raw) > 65536 or raw != text.encode("utf-8"):
            return None
        revision = receipt["revision"]
        if not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", revision):
            return None

        def git(*args):
            return subprocess.check_output(
                ["git", "--no-replace-objects", "--literal-pathspecs", "-C", str(workspace), *args],
                env=git_env(),
                timeout=5,
                stderr=subprocess.DEVNULL,
            )

        entry = git("ls-tree", "-z", "-l", revision, "--", path.as_posix())
        meta, name = entry.split(b"\t", 1)
        mode, kind, oid, size = meta.split()
        if (
            mode not in (b"100644", b"100755")
            or kind != b"blob"
            or int(size) != len(raw)
            or name != path.as_posix().encode() + b"\0"
            or git("cat-file", "blob", oid.decode()) != raw
        ):
            return None
    except (OSError, ValueError, subprocess.SubprocessError):
        return None
    return {"sha256": sha256(raw).hexdigest(), "revision": receipt["revision"]}


def fallback(workspace, reason):
    publisher = Path(__file__).with_name("workflow-fallback.py")
    try:
        published = subprocess.run(
            [sys.executable, str(publisher), "xerj", "rg_or_cognee", reason, "--workspace", str(workspace)],
            check=False,
            timeout=5,
        )
    except (OSError, subprocess.TimeoutExpired):
        print("Fallback publication unavailable", file=sys.stderr)
        return 1
    if published.returncode:
        return published.returncode
    print("rg_or_cognee")
    return 75


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("keyword", "vector", "hybrid", "facts", "lookup"))
    selection = parser.add_mutually_exclusive_group(required=True)
    selection.add_argument("--scope", help="Exact unmanaged index or facts namespace")
    selection.add_argument("--receipt", type=Path, help="Verified Git document index receipt")
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument(
        "--snippet-chars",
        type=int,
        default=480,
        help="Maximum displayed source characters per document, from 80 to 1000",
    )
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    parser.add_argument(
        "--before-web", action="store_true", help="Require source evidence for all supplied exact literals"
    )
    parser.add_argument(
        "--verify-source", action="store_true", help="Check matched source bytes in the receipt-bound checkout"
    )
    parser.add_argument("--rtx-host", choices=("omen.megabyte.space", "legion.megabyte.space"))
    parser.add_argument(
        "--vector-contract", type=Path, help="Approved local JSON contract with index, model and dimensions"
    )
    args = parser.parse_args()
    if not 80 <= args.snippet_chars <= 1000:
        parser.error("--snippet-chars must be between 80 and 1000")
    try:
        raw = sys.stdin.buffer.read(65537)
        if len(raw) > 65536:
            raise ValueError("input JSON must be at most 65536 bytes")
        request = decode(raw)
        if not isinstance(request, dict) or not 1 <= args.port <= 65535:
            raise ValueError("provide a JSON object and a valid local TCP port")
        if args.verify_source and not args.receipt:
            raise ValueError("--verify-source requires a Git document receipt")
        if (args.before_web or args.verify_source) and (
            args.mode not in ("keyword", "hybrid") or not request.get("literals")
        ):
            raise ValueError("source checks require keyword or hybrid mode and exact literals")
        scope, receipt = args.scope, None
        if args.receipt:
            if args.mode in ("facts", "lookup"):
                raise ValueError("Git document receipts cannot select facts namespaces")
            receipt, reason = check_receipt(args.receipt, args.workspace, args.port)
            if reason:
                return fallback(args.workspace, reason)
            scope = receipt["index"]
        text, vector = request.get("query"), request.get("vector")
        options = {
            "subject": request.get("subject"),
            "relation": request.get("relation"),
            "revision": request.get("revision"),
            "literals": request.get("literals"),
        }
        if args.rtx_host or args.vector_contract:
            if not args.rtx_host or not args.vector_contract or args.mode != "hybrid" or vector is not None:
                raise ValueError(
                    "RTX query vectors require hybrid mode, a host and a contract, with no supplied vector"
                )
            build_query(args.mode, scope, text, [1], args.limit, **options)
            contract = embedding_contract(args.vector_contract, scope)
            vector, status = managed_vector(args.rtx_host, args.workspace, text, contract)
            if status:
                return status
        path, payload = build_query(args.mode, scope, text, vector, args.limit, **options)
    except (subprocess.TimeoutExpired, RecursionError):
        parser.error("helper timed out or JSON nesting exceeded the limit")
    except (OSError, ValueError, OverflowError) as error:
        parser.error(str(error))
    result, reason = local_query(args.port, path, payload)
    if not reason and args.receipt:
        current_receipt, reason = check_receipt(args.receipt, args.workspace, args.port)
        if not reason and current_receipt != receipt:
            reason = "XERJ active index receipt changed during the query"
    if not reason and (args.before_web or args.verify_source):
        evidence_path = local_evidence(result, request["literals"])
        if evidence_path is None:
            reason = "XERJ did not return one source covering all requested literals"
        else:
            evidence = {"path": evidence_path, "literals": request["literals"]}
            if args.verify_source:
                checked = verify_source(args.workspace, receipt, result, evidence_path)
                if checked is None:
                    reason = "XERJ result did not match the current scoped source file"
                else:
                    evidence["source_verified"] = checked
            result["local_evidence"] = evidence
    if reason:
        return fallback(args.workspace, reason)
    if args.mode in ("keyword", "vector", "hybrid"):
        limit_search_presentation(result, args.limit, args.snippet_chars, text, request.get("literals"))
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
