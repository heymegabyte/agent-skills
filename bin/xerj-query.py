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


def build_query(mode, scope, text, vector, limit):
    if not re.fullmatch(r"[a-z][a-z0-9_-]{0,62}", scope):
        raise ValueError("provide one exact index or namespace name")
    if not 1 <= limit <= 10:
        raise ValueError("limit must be between 1 and 10")
    if mode != "vector" and (not isinstance(text, str) or not 1 <= len(text.strip()) <= 500):
        raise ValueError("provide a query of up to 500 characters")
    if mode == "facts":
        return f"/_facts/{scope}/_ask", {"question": text}
    term = {"match": {"text": text}}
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
        query = {"hybrid": {"queries": [{"query": term, "weight": 1}, {"query": knn, "weight": 1}],
                            "fusion": "rrf"}}
    return f"/{scope}/_search", {"query": query, "size": limit, "_source": ["text"]}


def local_query(port, path, payload):
    connection = HTTPConnection("127.0.0.1", port, timeout=12)
    try:
        connection.request("POST", path, json.dumps(payload), {"Content-Type": "application/json"})
        response = connection.getresponse()
        if response.status != 200:
            return None, f"XERJ returned HTTP {response.status}"
        raw = response.read(262145)
        if len(raw) > 262144:
            return None, "XERJ response exceeded the evidence limit"
        result = json.loads(raw)
        key, expected_type = ("final_status", str) if path.startswith("/_facts/") else ("hits", dict)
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("keyword", "vector", "hybrid", "facts"))
    parser.add_argument("--scope", required=True)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    args = parser.parse_args()
    try:
        raw = sys.stdin.buffer.read(65537)
        if len(raw) > 65536:
            raise ValueError("input JSON must be at most 65536 bytes")
        request = json.loads(raw)
        if not isinstance(request, dict) or not 1 <= args.port <= 65535:
            raise ValueError("provide a JSON object and a valid local TCP port")
        path, payload = build_query(args.mode, args.scope, request.get("query"), request.get("vector"), args.limit)
    except (ValueError, OverflowError) as error:
        parser.error(str(error))
    result, reason = local_query(args.port, path, payload)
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
