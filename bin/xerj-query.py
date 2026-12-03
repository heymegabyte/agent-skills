#!/usr/bin/env python3
"""Query one explicitly named index or facts namespace on a local XERJ node."""

import argparse
from http.client import HTTPConnection, HTTPException
import json
import math
from pathlib import Path
import re
import subprocess
import sys


def build_query(mode, scope, text, vector, limit, *, subject=None, relation=None, revision=None, literals=None):
    if not re.fullmatch(r"[a-z][a-z0-9_-]{0,62}", scope):
        raise ValueError("provide one exact index or namespace name")
    if not 1 <= limit <= 10:
        raise ValueError("limit must be between 1 and 10")
    if literals is not None and (
        mode not in ("keyword", "hybrid") or not isinstance(literals, list) or not 1 <= len(literals) <= 8
        or any(not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_.:-]{1,80}", value)
               for value in literals)
    ):
        raise ValueError("provide one to eight exact literals for keyword or hybrid search")
    facts_mode = mode in ("facts", "lookup")
    if revision is not None and (not facts_mode or type(revision) is not int or revision < 1):
        raise ValueError("revision must be a positive integer for a facts query")
    revision_arg = {} if revision is None else {"revision": revision}
    if mode == "lookup":
        if any(not isinstance(value, str) or not 1 <= len(value.strip()) <= 200
               for value in (subject, relation)):
            raise ValueError("provide a subject and relation of up to 200 characters each")
        return f"/_facts/{scope}/_lookup", {"subject": subject, "relation": relation, **revision_arg}
    if mode != "vector" and (not isinstance(text, str) or not 1 <= len(text.strip()) <= 500):
        raise ValueError("provide a query of up to 500 characters")
    if mode == "facts":
        return f"/_facts/{scope}/_ask", {"question": text, **revision_arg}
    term = {"match": {"text": text}}
    if literals:
        term = {"bool": {"should": [
            term, *[{"term": {"literals": {"value": value, "boost": 4}}}
                    for value in sorted(set(literals))],
        ], "minimum_should_match": 1}}
    if mode in ("vector", "hybrid"):
        if not isinstance(vector, list) or not 1 <= len(vector) <= 4096 or any(
            type(value) not in (int, float) or not math.isfinite(value) for value in vector
        ):
            raise ValueError("provide a finite numeric query vector")
        knn = {"knn": {"field": "vec", "query_vector": vector, "k": limit}}
    if mode == "keyword":
        query = term
    elif mode == "vector":
        query = knn
    else:
        query = {"hybrid": {"queries": [{"query": term, "weight": 2 if literals else 1}, {"query": knn, "weight": 1}],
                            "fusion": "rrf"}}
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
        result = json.loads(raw)
        if path.endswith("/_lookup"):
            key, expected_type = "status", str
        elif path.endswith("/_ask"):
            key, expected_type = "final_status", str
        else:
            key, expected_type = "hits", dict
        if not isinstance(result, dict) or not isinstance(result.get(key), expected_type):
            return None, "XERJ returned an unexpected query response"
        return result, None
    except TimeoutError:
        return None, "XERJ query timed out"
    except (OSError, HTTPException):
        return None, "Local XERJ endpoint is unreachable"
    except ValueError:
        return None, "XERJ returned an unreadable response"
    finally:
        connection.close()


def local_evidence(result, literals):
    """Return the source path of a hit containing every requested exact literal."""
    hits = result["hits"].get("hits")
    if not isinstance(hits, list):
        return None
    for hit in hits:
        source = hit.get("_source") if isinstance(hit, dict) else None
        if not isinstance(source, dict):
            continue
        path, text, indexed = source.get("path"), source.get("text"), source.get("literals")
        if not isinstance(path, str) or not path.strip() or not isinstance(text, str) or not isinstance(indexed, list):
            continue
        if all(token in indexed and re.search(
            rf"(?<![A-Za-z0-9_.:-]){re.escape(token)}(?![A-Za-z0-9_-]|[.:-][A-Za-z0-9_-])", text,
        ) for token in literals):
            return path
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("keyword", "vector", "hybrid", "facts", "lookup"))
    parser.add_argument("--scope", required=True)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    parser.add_argument("--before-web", action="store_true",
                        help="Require source evidence for all supplied exact literals")
    args = parser.parse_args()
    try:
        raw = sys.stdin.buffer.read(65537)
        if len(raw) > 65536:
            raise ValueError("input JSON must be at most 65536 bytes")
        request = json.loads(raw)
        if not isinstance(request, dict) or not 1 <= args.port <= 65535:
            raise ValueError("provide a JSON object and a valid local TCP port")
        if args.before_web and (
            args.mode not in ("keyword", "hybrid") or not request.get("literals")
        ):
            raise ValueError("--before-web requires keyword or hybrid mode and exact literals")
        path, payload = build_query(
            args.mode, args.scope, request.get("query"), request.get("vector"), args.limit,
            subject=request.get("subject"), relation=request.get("relation"), revision=request.get("revision"),
            literals=request.get("literals"),
        )
    except (ValueError, OverflowError) as error:
        parser.error(str(error))
    result, reason = local_query(args.port, path, payload)
    if not reason and args.before_web:
        evidence_path = local_evidence(result, request["literals"])
        if evidence_path is None:
            reason = "XERJ did not return one source covering all requested literals"
        else:
            result["local_evidence"] = {"path": evidence_path, "literals": request["literals"]}
    if reason:
        publisher = Path(__file__).with_name("workflow-fallback.py")
        published = subprocess.run(
            [sys.executable, str(publisher), "xerj", "rg_or_cognee", reason,
             "--workspace", str(args.workspace)],
            check=False,
        )
        if published.returncode:
            return published.returncode
        print("rg_or_cognee")
        return 75
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
