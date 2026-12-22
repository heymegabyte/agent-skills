#!/usr/bin/env python3
"""Exercise staged local context tools with a disposable runner fixture."""

import argparse
import hashlib
import json
import math
import os
import platform
import re
import runpy
import select
import shlex
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from rtk_artifacts import Artifacts
from rtk_output import present

PROTOCOL = "2025-03-26"
MAX_RESPONSE = 1024 * 1024


def decode_object(data):
    def unique(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("Ambiguous JSON keys")
        return result

    def finite_number(text):
        value = float(text)
        if math.isfinite(value):
            return value
        raise ValueError("Invalid JSON number")

    if len(data) > MAX_RESPONSE:
        raise ValueError("Oversized probe response")
    result = json.loads(
        data.decode("utf-8"), object_pairs_hook=unique, parse_constant=finite_number, parse_float=finite_number
    )
    if not isinstance(result, dict):
        raise ValueError("Expected a JSON object")
    return result


def verified_binary(readiness):
    doctor = runpy.run_path(str(Path(__file__).with_name("rtk-doctor.py")))
    saved = decode_object(doctor["read_file"](readiness, nofollow=True))
    # Recheck the current PATH and release archive independently of the saved path.
    pin = doctor["PIN"]
    target, _ = pin["ARTIFACTS"][(platform.system(), platform.machine())]
    archive = Path.home() / ".cache/emdash-rtk" / pin["VERSION"] / f"rtk-oss-{target}.tar.gz"
    current = doctor["inspect_binary"]("rtk", archive)
    policy = doctor["ROOT"] / "policies/operational-prompt-hydration.md"
    if (
        current.get("state") != "installed"
        or current != saved.get("binary")
        or saved.get("policy_sha256") != hashlib.sha256(policy.read_bytes()).hexdigest()
    ):
        raise ValueError("RTK readiness evidence does not match the current installation")
    return current


def graph_content(reply):
    content = reply.get("structuredContent")
    if reply.get("isError", False) is not False or "error" in reply or not isinstance(content, dict):
        raise ValueError("Invalid graph response")
    return content


def has_marker(content):
    columns = content.get("cols")
    groups = content.get("groups")
    if (
        not isinstance(columns, list)
        or columns.count("name") != 1
        or columns.count("label") != 1
        or not isinstance(groups, list)
        or content.get("truncated")
    ):
        return False
    for group in groups:
        if not isinstance(group, dict) or group.get("file") != "marker.ts":
            continue
        rows = group.get("rows")
        if isinstance(rows, list) and any(
            isinstance(row, list)
            and len(row) == len(columns)
            and row[columns.index("name")] == "runnerContextMarker"
            and row[columns.index("label")] == "Function"
            for row in rows
        ):
            return True
    return False


def rpc_result(line, response_id):
    reply = decode_object(line)
    if reply.get("jsonrpc") != "2.0" or "error" in reply:
        raise ValueError("Invalid JSON-RPC response")
    if "id" not in reply and "result" not in reply and isinstance(reply.get("method"), str):
        return None  # A notification can precede the response.
    if (
        type(reply.get("id")) is not int
        or reply["id"] != response_id
        or "method" in reply
        or not isinstance(reply.get("result"), dict)
    ):
        raise ValueError("Unexpected JSON-RPC response")
    return reply["result"]


def validate_initialize(result):
    info = result.get("serverInfo")
    capabilities = result.get("capabilities")
    if (
        result.get("protocolVersion") != PROTOCOL
        or not isinstance(info, dict)
        or info.get("name") != "context-mode"
        or not isinstance(info.get("version"), str)
        or not info["version"].strip()
        or not isinstance(capabilities, dict)
        or not isinstance(capabilities.get("tools"), dict)
    ):
        raise ValueError("Context Mode negotiation failed")


def validate_stats(result):
    content = result.get("content")
    if result.get("isError", False) is not False or "error" in result or not isinstance(content, list):
        raise ValueError("Invalid Context Mode statistics result")
    headers = 0
    for item in content:
        if not isinstance(item, dict) or item.get("type") != "text" or not isinstance(item.get("text"), str):
            raise ValueError("Invalid Context Mode statistics item")
        text = item["text"]
        if text.startswith("ctx_stats:"):
            if not re.match(
                r"ctx_stats: (?:100|[0-9]{1,2})% kept out all-time, "
                r"(?:100|[0-9]{1,2})% this session\.(?:\r?\n|$)",
                text,
            ):
                raise ValueError("Malformed Context Mode statistics header")
            headers += 1
    if headers != 1:
        raise ValueError("Expected one Context Mode statistics header")


def probe_rtk(receipt, readiness, checkout, execute):
    receipt["stage"] = "rtk-provenance"
    binary = verified_binary(readiness)
    executable = Path(binary["path"])
    receipt["stage"] = "rtk-search"
    fixture = checkout / "diagnostics.txt"
    marker = "runner concealed diagnostic café"
    lines = [f"RTK fixture row {row:03} with retained context" for row in range(1, 261)]
    lines[129] = "RTK fixture " + marker
    fixture.write_bytes(("\n".join(lines) + "\n").encode())
    argv = ("rg", "-nH", "--", "RTK fixture", fixture.name)
    raw = execute(*argv, text=False)
    receipt["stage"] = "rtk-recovery"
    store = Artifacts(checkout.parent / "recovery")
    references = []

    def retain(data):
        reference = store.retain(data)
        references.append(reference)
        return reference

    started = time.monotonic()
    preview, classification = present(
        shlex.join(argv), raw, exit_code=0, truncated=False, binary=executable, retain=retain
    )
    if (
        classification != "filtered"
        or len(references) != 1
        or not 0 < len(preview) < len(raw)
        or marker.encode() not in raw
        or marker.encode() in preview
        or store.recover(references[0]) != raw
    ):
        raise ValueError("RTK presentation or exact recovery failed")
    return {
        "state": "verified",
        "version": binary["version"],
        "rawBytes": len(raw),
        "presentedBytes": len(preview),
        "recoveryExact": True,
        "presentationMs": round((time.monotonic() - started) * 1000),
    }


def probe(receipt, rtk_readiness=None):
    receipt["stage"] = "staged-runtime"
    pins = runpy.run_path(str(Path(__file__).resolve().parents[1] / "bootstrap/stage-context-tools.py"))
    prefix = Path.home() / ".local/share/emdash-context-tools"
    cbm_version = pins["CBM_VERSION"]
    context_version = pins["CONTEXT_VERSION"]
    _, cbm_digest = pins["CBM_ARTIFACTS"][(platform.system(), platform.machine())]
    cbm = prefix / f"codebase-memory-{cbm_version}-{cbm_digest[:16]}/codebase-memory-mcp"
    context = prefix / f"context-mode-{context_version}-{pins['CONTEXT_SHA256'][:16]}/server.mjs"
    node = shutil.which("node")
    if not node or not cbm.is_file() or not context.is_file():
        raise ValueError("Staged context runtime is unavailable")

    # macOS's default temporary path can exceed the Unix socket path limit.
    temp_parent = "/private/tmp" if platform.system() == "Darwin" else None
    with tempfile.TemporaryDirectory(prefix="runner-context-", dir=temp_parent) as temporary:
        root = Path(temporary)
        home = root / "home"
        home.mkdir()
        checkout = root / "checkout"
        checkout.mkdir()
        env = {
            "HOME": str(home),
            "PATH": os.environ["PATH"],
            "XDG_CACHE_HOME": str(home),
            "XDG_CONFIG_HOME": str(home),
            "XDG_DATA_HOME": str(home),
        }

        # CBM coordinates per account unless the fixture also isolates its daemon endpoint.
        graph_env = {**env, "CBM_RUNTIME_DIR": str(root)}

        def execute(*argv, command_env=env, text=True):
            return subprocess.run(
                argv, cwd=checkout, env=command_env, timeout=25, check=True, capture_output=True, text=text
            ).stdout

        def graph(tool, arguments):
            raw = execute(
                str(cbm), "cli", "--quiet", "--json", tool, json.dumps(arguments), command_env=graph_env, text=False
            )
            return graph_content(decode_object(raw))

        receipt["stage"] = "fixture-git"
        execute("git", "init", "-q")
        (checkout / "marker.ts").write_text("export function runnerContextMarker() { return 42; }\n")
        execute("git", "add", "marker.ts")
        execute(
            "git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "fixture"
        )
        receipt["stage"] = "graph-index"
        indexed = graph("index_repository", {"repo_path": str(checkout), "name": "runner_probe", "mode": "fast"})
        if indexed.get("status") != "indexed" or indexed.get("project") != "runner_probe":
            raise ValueError("Codebase Memory did not index the fixture")
        receipt["stage"] = "graph-search"
        reply = graph(
            "search_graph",
            {"project": "runner_probe", "name_pattern": "runnerContextMarker", "limit": 5, "format": "json"},
        )
        if not has_marker(reply):
            raise ValueError("Codebase Memory did not return the fixture symbol")

        requests = [
            {
                "id": 1,
                "method": "initialize",
                "params": {
                    "protocolVersion": PROTOCOL,
                    "capabilities": {},
                    "clientInfo": {"name": "runner-probe", "version": "1"},
                },
            },
            {"method": "notifications/initialized"},
            {"id": 2, "method": "tools/call", "params": {"name": "ctx_stats", "arguments": {}}},
        ]
        receipt["stage"] = "context-launch"
        server = subprocess.Popen(
            [node, str(context), "--agent", "codex"],
            cwd=checkout,
            env=env,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
        )
        try:
            deadline = time.monotonic() + 25
            buffer = b""

            def exchange(payload, response_id):
                nonlocal buffer
                # A partial frame already observed cannot answer a request we have yet to send.
                predates_request = bool(buffer)
                remaining = MAX_RESPONSE - len(buffer)
                server.stdin.write(
                    b"".join((json.dumps({"jsonrpc": "2.0", **request}) + "\n").encode() for request in payload)
                )
                server.stdin.flush()
                while time.monotonic() < deadline:
                    while b"\n" in buffer:
                        line, buffer = buffer.split(b"\n", 1)
                        result = rpc_result(line, response_id)
                        if predates_request and result is not None:
                            raise ValueError("Premature response")
                        predates_request = False
                        if result is not None:
                            # Only notifications can legitimately follow a completed call
                            # before this client has issued its next request.
                            while b"\n" in buffer:
                                extra, buffer = buffer.split(b"\n", 1)
                                if rpc_result(extra, response_id) is not None:
                                    raise ValueError("Duplicate response")
                            return result
                    ready, _, _ = select.select([server.stdout], [], [], max(0, deadline - time.monotonic()))
                    if not ready:
                        break
                    chunk = os.read(server.stdout.fileno(), 16384)
                    if not chunk:
                        break
                    buffer += chunk
                    remaining -= len(chunk)
                    if remaining < 0:
                        raise ValueError("Context Mode emitted an oversized response")
                raise ValueError("Context Mode response unavailable")

            receipt["stage"] = "context-initialize"
            validate_initialize(exchange(requests[:1], 1))
            receipt["stage"] = "context-stats"
            validate_stats(exchange(requests[1:], 2))
        finally:
            server.terminate()
            try:
                server.wait(timeout=3)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
            server.stdin.close()
            server.stdout.close()
        rtk = probe_rtk(receipt, rtk_readiness, checkout, execute) if rtk_readiness is not None else None
    return {
        "state": "verified",
        **({"rtk": rtk} if rtk is not None else {}),
        "codebaseMemory": cbm_version,
        "contextMode": context_version,
        "graphCall": "search_graph",
        "contextCall": "ctx_stats",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rtk-readiness", type=Path)
    args = parser.parse_args()
    receipt = {"state": "degraded", "reason": "Local context tool execution could not be verified"}
    try:
        print(json.dumps(probe(receipt, args.rtk_readiness)))
    except (OSError, ValueError, KeyError, RecursionError, subprocess.SubprocessError) as error:
        receipt["errorType"] = type(error).__name__
        if isinstance(error, subprocess.CalledProcessError):
            receipt["exitCode"] = error.returncode
        print(json.dumps(receipt))
        raise SystemExit(1) from None
