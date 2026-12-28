"""Index and retrieve a bounded evidence slice through a private Context Mode session."""

import asyncio
import json
import math
import os
import re
import signal
import stat
import subprocess
import sys
import tempfile
from collections import Counter
from contextlib import suppress
from pathlib import Path
from urllib.parse import unquote

DEFAULT_SERVER = (
    Path.home() / ".local" / "share" / "emdash-context-tools" / "context-mode-2.2.4-4f77b4f6b398db60" / "server.mjs"
)
EVIDENCE_BYTES = 4096
MAX_REPLY_DEPTH = 128
FRAME_BYTES = 1024 * 1024
PROTOCOL = "2025-03-26"
DEPENDENCY_LINES = (
    ("deprecations", re.compile(r"^(?:npm\s+warn\s+deprecated\b|(?:pnpm\s+)?WARN\s+deprecated\b)", re.I)),
    ("packageProgress", re.compile(r"^Progress: resolved \d+, reused \d+, downloaded \d+, added \d+")),
    ("packageCache", re.compile(r"^(?:Requirement already satisfied:|Using cached\s+\S+\.(?:whl|tar\.gz)\b)")),
    ("vendorFrames", re.compile(r'^(?:at\s|File\s+").*(?:/node_modules/|/site-packages/)')),
)


def decode_reply(line):
    def unique_fields(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("Duplicate Context Mode response field")
        return result

    def finite(text):
        value = float(text)
        if not math.isfinite(value):
            raise ValueError("Invalid Context Mode number")
        return value

    try:
        reply = json.loads(
            line.decode("utf-8"), object_pairs_hook=unique_fields, parse_float=finite, parse_constant=finite
        )
        # Decoder recursion limits vary between Python releases.
        stack = [iter((reply,))]
        while stack:
            for value in stack[-1]:
                if isinstance(value, (dict, list)):
                    if len(stack) > MAX_REPLY_DEPTH:
                        raise ValueError("Context Mode response nesting exceeds limit")
                    stack.append(iter(value.values() if isinstance(value, dict) else value))
                    break
            else:
                stack.pop()
        return reply
    except RecursionError:
        raise ValueError("Context Mode response nesting exceeds limit") from None


def stop_process_group(pid):
    with suppress(ProcessLookupError):
        os.killpg(pid, signal.SIGKILL)


def capture_command(argv, workspace, stream, timeout):
    with subprocess.Popen(
        argv, cwd=workspace, stdin=subprocess.DEVNULL, stdout=stream, stderr=subprocess.STDOUT, start_new_session=True
    ) as child:
        try:
            status = child.wait(timeout=timeout)
            return status if status >= 0 else 128 - status
        finally:
            stop_process_group(child.pid)
            child.wait()


async def index_and_search(server, workspace, state, source, content, queries, *, file_path=None, url=None):
    state.mkdir(parents=True, mode=0o700, exist_ok=True)
    identity = state.lstat()
    if not stat.S_ISDIR(identity.st_mode) or identity.st_uid != os.getuid() or identity.st_mode & 0o077:
        raise ValueError("Context Mode session state requires a private, caller-owned directory")
    with tempfile.TemporaryDirectory(prefix="session-", dir=state) as directory:
        return await _index_and_search(
            server, workspace, Path(directory).resolve(), source, content, queries, file_path=file_path, url=url
        )


async def _index_and_search(server, workspace, state, source, content, queries, *, file_path, url):
    worker = await asyncio.create_subprocess_exec(
        "node",
        str(server),
        "--agent",
        "codex",
        cwd=workspace,
        env={**os.environ, "CONTEXT_MODE_DATA_DIR": str(state)},
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.DEVNULL,
        start_new_session=True,
        limit=FRAME_BYTES,
    )

    async def request(method, params=None, identifier=None):
        event = {"jsonrpc": "2.0", "method": method}
        if identifier is not None:
            event.update(id=identifier, params=params)
        worker.stdin.write(json.dumps(event).encode() + b"\n")
        await worker.stdin.drain()
        if identifier is None:
            return
        while line := await worker.stdout.readline():
            reply = decode_reply(line)
            if not isinstance(reply, dict) or reply.get("jsonrpc") != "2.0":
                raise ValueError("Invalid Context Mode RPC envelope")
            if "method" in reply and not {"error", "result"}.intersection(reply):
                if "id" not in reply and isinstance(reply["method"], str):
                    continue
                if reply["method"] == "ping" and type(reply.get("id")) in (str, int):
                    pong = {"jsonrpc": "2.0", "id": reply["id"], "result": {}}
                    worker.stdin.write(json.dumps(pong).encode() + b"\n")
                    await worker.stdin.drain()
                    continue
            result = reply.get("result")
            if (
                type(reply.get("id")) is not int
                or reply["id"] != identifier
                or "method" in reply
                or "error" in reply
                or not isinstance(result, dict)
                or result.get("isError", False) is not False
            ):
                raise RuntimeError(f"Context Mode request failed: {method}")
            if method == "tools/call":
                entries = result.get("content")
                if not isinstance(entries, list) or not all(
                    isinstance(entry, dict)
                    and isinstance(entry.get("type"), str)
                    and (entry["type"] != "text" or isinstance(entry.get("text"), str))
                    for entry in entries
                ):
                    raise ValueError("Invalid Context Mode tool content")
                return [entry["text"] for entry in entries if entry["type"] == "text"]
            return result
        raise RuntimeError("Context Mode closed the MCP session")

    try:
        hello = await request(
            "initialize",
            {
                "protocolVersion": PROTOCOL,
                "capabilities": {},
                "clientInfo": {"name": "workflow-context", "version": "1"},
            },
            1,
        )
        capabilities = hello.get("capabilities")
        if (
            hello.get("protocolVersion") != PROTOCOL
            or not isinstance(capabilities, dict)
            or not isinstance(capabilities.get("tools"), dict)
        ):
            raise ValueError("Context Mode protocol or tools unavailable")
        await request("notifications/initialized")
        artifact = {"path": str(file_path)} if file_path is not None else {"content": content}
        if url is not None:
            artifact = {"url": url}
        indexed = await request("tools/call", {"name": "ctx_index", "arguments": {"source": source, **artifact}}, 2)
        if url is not None:
            summary = indexed[0] if indexed else ""
            index = re.match(r"^Indexed 1 source\(s\), [1-9][0-9]* chunk\(s\) from (s[0-9a-z]+)\.", summary)
            if not index:
                raise RuntimeError("Context Mode could not index a readable web source")
            source = index[1]
        excerpts = []
        for identifier, query in enumerate(queries, 3):
            result = await request(
                "tools/call",
                {
                    "name": "ctx_search",
                    "arguments": {
                        "scope": "session",
                        "source": source,
                        "queries": [query],
                    },
                },
                identifier,
            )
            excerpts.append("\n".join(result))
        return excerpts
    finally:
        worker.stdin.close()
        try:
            with suppress(asyncio.TimeoutError):
                await asyncio.wait_for(worker.wait(), 2)
        finally:
            stop_process_group(worker.pid)
            # A full stdout pipe can keep wait() pending even after exit.
            while await worker.stdout.read(65536):
                pass
            await worker.wait()


def budget_excerpt(text, budget, *, tail=False):
    def excerpt(length):
        return text[len(text) - length :] if tail else text[:length]

    if len(json.dumps(text)) - 2 <= budget:
        return {"excerpt": text}
    low, high = 0, min(budget, len(text))
    while low < high:
        middle = (low + high + 1) // 2
        if len(json.dumps(excerpt(middle))) - 2 <= budget:
            low = middle
        else:
            high = middle - 1
    return {"excerpt": excerpt(low), "excerptLimited": True}


def focus_excerpt(text, query, budget):
    result = budget_excerpt(text, budget)
    match = re.compile(re.escape(query), re.IGNORECASE)
    body_offset = text.find("\n") + 1 if text.startswith('Query "') else 0
    if result.get("excerptLimited") and not match.search(result["excerpt"], body_offset):
        if hit := match.search(text, body_offset):
            start = text.rfind("\n", body_offset, hit.start()) + 1 or body_offset
            if len(json.dumps(text[start : hit.end()])) - 2 > budget:
                start = hit.start()
            return {**budget_excerpt(text[start:], budget), "excerptLimited": True}
    return result


def emit_notice(kind, message):
    print(f"[{kind}] {message}", file=sys.stderr)
    return {"kind": kind, "message": message}


def publish_context_fallback(workspace, reason):
    publisher = Path(__file__).with_name("workflow-fallback.py")
    result = subprocess.run(
        [sys.executable, publisher, "context_mode", "bounded_read", reason, "--workspace", workspace],
        check=True,
        stdout=subprocess.PIPE,
        text=True,
        timeout=10,
    )
    banner = result.stdout.strip()
    print(banner, file=sys.stderr)
    return banner


def announce_excerpt_limits(result, budget):
    slices = result.get("matches", [result])
    limited = sum(bool(slice_.get("excerptLimited")) for slice_ in slices)
    if limited:
        result["notices"] = [
            emit_notice(
                "output_limit",
                f"{limited} evidence excerpt(s) were limited to a shared {budget}-byte serialized budget.",
            )
        ]
    return result


def inspect_url(url, workspace, state, server, queries, timeout, captured_file=None):
    try:
        if not server.is_file():
            raise OSError("Context Mode server unavailable")
        excerpts = asyncio.run(
            asyncio.wait_for(
                index_and_search(
                    server.resolve(),
                    workspace,
                    state,
                    "public-research",
                    None,
                    queries,
                    url=url,
                ),
                timeout,
            )
        )
        if not all(excerpt.strip() for excerpt in excerpts):
            raise ValueError("Context Mode returned no research evidence")
        share = EVIDENCE_BYTES // len(queries)
        return announce_excerpt_limits(
            {
                "status": 0,
                "route": "context_mode",
                "sourceUrl": url,
                "matches": [
                    {"query": query, **focus_excerpt(excerpt, query, share)}
                    for query, excerpt in zip(queries, excerpts, strict=True)
                ],
            },
            EVIDENCE_BYTES,
        )
    except (TimeoutError, OSError, RuntimeError, ValueError) as error:
        timed_out = isinstance(error, asyncio.TimeoutError)
        reason = (
            f"Context Mode public research query exceeded its {timeout}-second deadline"
            if timed_out
            else "Context Mode could not retrieve the public research source"
        )
        if captured_file is None:
            return {
                "status": 1,
                "route": "unavailable",
                "sourceUrl": url,
                "notices": [emit_notice("context_timeout" if timed_out else "source_unavailable", reason)],
            }
        banner = publish_context_fallback(workspace, reason)
        size = captured_file.stat().st_size
        with captured_file.open("rb") as stream:
            stream.seek(max(0, size - EVIDENCE_BYTES))
            excerpt = stream.read(EVIDENCE_BYTES).decode(errors="replace")
        report = {
            "status": 0,
            "route": "bounded_read",
            "sourceUrl": url,
            "sourceKind": "captured_file",
            "fallbackBanner": banner,
            **budget_excerpt(excerpt, EVIDENCE_BYTES, tail=True),
        }
        if size > EVIDENCE_BYTES:
            report["excerptLimited"] = True
        report = announce_excerpt_limits(report, EVIDENCE_BYTES)
        if timed_out:
            report.setdefault("notices", []).insert(0, {"kind": "context_timeout", "message": reason})
        return report


def dependency_summary(file_path, filtered):
    counts = Counter()
    samples = {}
    with file_path.open("rb") as source, filtered.open("wb") as primary:
        while raw := source.readline(4096):
            line = raw.decode(errors="replace").strip()
            category = next((name for name, pattern in DEPENDENCY_LINES if pattern.match(line)), None)
            if category:
                counts[category] += 1
                if category not in samples:
                    samples[category] = budget_excerpt(line, 192)["excerpt"]
            else:
                primary.write(raw)
            while raw and not raw.endswith(b"\n"):
                raw = source.readline(4096)
                if not category:
                    primary.write(raw)
    return {"lines": sum(counts.values()), "byKind": dict(counts), "samples": samples}


def inspect_file(
    file_path, workspace, state, server, queries, *, budget=EVIDENCE_BYTES, include_vendor=False, timeout=30
):
    if include_vendor or file_path.suffix != ".log":
        return _inspect_file(file_path, workspace, state, server, queries, budget, timeout)
    with tempfile.TemporaryDirectory(prefix="workflow-log-filter-") as temporary:
        filtered = Path(temporary).resolve() / file_path.name
        summary = dependency_summary(file_path, filtered)
        if not summary["lines"]:
            return _inspect_file(file_path, workspace, state, server, queries, budget, timeout)
        result = {"route": "dependency_summary"}
        if filtered.stat().st_size:
            result = _inspect_file(filtered, workspace, state, server, queries, budget, timeout)
        return {**result, "bytes": file_path.stat().st_size, "dependencyNoise": summary}


def _inspect_file(file_path, workspace, state, server, queries, budget, timeout):
    if isinstance(queries, str):
        queries = [queries]
    size = file_path.stat().st_size
    try:
        if not server.is_file():
            raise OSError("Context Mode server unavailable")
        excerpts = asyncio.run(
            asyncio.wait_for(
                index_and_search(
                    server.resolve(),
                    file_path.parent,
                    state,
                    file_path.name,
                    None,
                    queries,
                    file_path=Path(file_path.name),
                ),
                timeout,
            )
        )
        if not all(excerpt.strip() for excerpt in excerpts):
            raise ValueError("Context Mode returned no evidence")
        if len(queries) == 1:
            return announce_excerpt_limits(
                {"route": "context_mode", "bytes": size, **focus_excerpt(excerpts[0], queries[0], budget)}, budget
            )
        share = budget // len(queries)
        return announce_excerpt_limits(
            {
                "route": "context_mode",
                "bytes": size,
                "matches": [
                    {"query": query, **focus_excerpt(excerpt, query, share)}
                    for query, excerpt in zip(queries, excerpts, strict=True)
                ],
            },
            budget,
        )
    except (TimeoutError, OSError, RuntimeError, ValueError) as error:
        timed_out = isinstance(error, asyncio.TimeoutError)
        reason = (
            f"Context Mode evidence query exceeded its {timeout}-second deadline"
            if timed_out
            else "Context Mode could not retrieve the scoped artifact"
        )
        banner = publish_context_fallback(workspace, reason)
        with file_path.open("rb") as stream:
            stream.seek(max(0, size - budget))
            excerpt = stream.read(budget).decode(errors="replace")
        evidence = budget_excerpt(excerpt, budget, tail=True)
        if size > budget:
            evidence["excerptLimited"] = True
        report = announce_excerpt_limits(
            {"route": "bounded_read", "bytes": size, "fallbackBanner": banner, **evidence}, budget
        )
        if timed_out:
            report.setdefault("notices", []).insert(0, {"kind": "context_timeout", "message": reason})
        return report


def summarize_diff(file_path):
    with file_path.open("rb") as patch:
        first = patch.readline(4096)
        if not (
            first.startswith(b"diff --git ") or (first.startswith(b"--- ") and patch.readline(4096).startswith(b"+++ "))
        ):
            return None
        patch.seek(0)
        hunks = 0
        continuation = False
        while line := patch.readline(4096):
            if not continuation and line.startswith((b"@@ ", b"@@@ ")):
                hunks += 1
            continuation = not line.endswith(b"\n")
    # Git parses its own patch grammar and handles quoted paths and binary records.
    with tempfile.TemporaryDirectory(prefix="workflow-diff-") as cwd, tempfile.TemporaryFile() as output:
        result = subprocess.run(
            ["git", "apply", "--numstat", "-z", "--", file_path],
            cwd=cwd,
            stdout=output,
            stderr=subprocess.DEVNULL,
            timeout=15,
        )
        if result.returncode:
            return None
        summary = {"fileCount": 0, "hunks": hunks, "added": 0, "deleted": 0, "binaryFiles": 0, "files": []}
        output.seek(0)
        pending = b""
        while chunk := output.read(8192):
            *records, pending = (pending + chunk).split(b"\0")
            for record in records:
                added, deleted, path = record.split(b"\t", 2)
                binary = added == b"-"
                row = {
                    "path": path.decode(errors="replace")[:240],
                    "binary": binary,
                    "added": None if binary else int(added),
                    "deleted": None if binary else int(deleted),
                }
                summary["fileCount"] += 1
                summary["binaryFiles"] += int(binary)
                summary["added"] += row["added"] or 0
                summary["deleted"] += row["deleted"] or 0
                if len(summary["files"]) < 12:
                    summary["files"].append(row)
        summary["filesOmitted"] = summary["fileCount"] - len(summary["files"])
        return summary


def first_diagnostic(file_path, workspace):
    """Extract bounded fields from a failure or the first unified diff hunk."""
    diagnostic = {}
    pending_message = False
    diff_path = None
    old_path = None
    deleted = False
    traceback_location = None
    in_traceback = False

    def relative_location(name):
        with suppress(OSError, RuntimeError, ValueError):
            candidate = (workspace / name).resolve()
            if candidate.is_relative_to(workspace):
                relative = candidate.relative_to(workspace)
                if not {"node_modules", "site-packages"}.intersection(relative.parts):
                    return str(relative)
        return None

    with file_path.open("rb") as stream:
        while raw := stream.readline(4096):
            if len(raw) == 4096 and not raw.endswith(b"\n"):
                # Ignore one oversized line without retaining it or parsing its continuation.
                while raw and not raw.endswith(b"\n"):
                    raw = stream.readline(4096)
                continue
            line = raw.decode(errors="replace").strip()
            if line == "Traceback (most recent call last):":
                in_traceback = True
                traceback_location = None
            if in_traceback:
                frame = re.match(r'^File "(.+)", line (\d+)', line)
                if frame and (path := relative_location(frame[1])):
                    traceback_location = {"path": path, "line": int(frame[2])}
            if line.startswith("--- a/"):
                old_path = line[6:].split("\t")[0]
                diff_path = None
            if line.startswith("+++ b/"):
                diff_path = line[6:].split("\t")[0]
                deleted = False
            elif line == "+++ /dev/null":
                diff_path = old_path
                deleted = True
            if diff_path and not diagnostic:
                hunk = re.match(r"^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@", line)
                if hunk:
                    return {"kind": "diff", "path": diff_path[:240], "line": int(hunk[1 if deleted else 2])}
            test = re.match(r"^not ok \d+\s*-\s*(.+)", line)
            if test:
                if diagnostic.get("test"):
                    break
                diagnostic.update(kind="failure", test=test[1][:240])
            if pending_message and line and line != "...":
                diagnostic.setdefault("message", line[:512])
                pending_message = False
            error = re.match(r"^(?:[A-Za-z]+Error(?: \[[A-Z_]+\])?:|error:)\s*(.+)$", line)
            if error:
                diagnostic.setdefault("kind", "failure")
                if error[1] in ("|-", "|", ">-"):
                    pending_message = True
                else:
                    diagnostic.setdefault("message", error[1].strip("'\"")[:512])
                if in_traceback and traceback_location:
                    diagnostic.update(traceback_location)
                    break
            field = re.match(r"^(expected|actual|operator):\s*(.+)$", line)
            if field and diagnostic.get("kind") == "failure":
                diagnostic.setdefault(field[1], field[2][:256])
            location = re.search(r"(file://[^)]+?):(\d+):(\d+)", line)
            if location and diagnostic.get("kind") == "failure" and "path" not in diagnostic:
                if path := relative_location(unquote(location[1][7:])):
                    diagnostic.update(path=path, line=int(location[2]), column=int(location[3]))
            if line == "..." and diagnostic.get("test"):
                break
    return diagnostic or None
