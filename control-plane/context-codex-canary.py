"""Run a local Codex MCP canary using verified artifacts and a disposable profile."""

import argparse
import json
import os
import pathlib
import select
import subprocess
import tempfile
import time

MAX_FRAME = 1024 * 1024


def read_frame(stream, buffered, deadline):
    while True:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError("app server response deadline")
        end = buffered.find(b"\n")
        if end >= 0:
            frame = buffered[:end]
            del buffered[: end + 1]
            try:
                value = json.loads(frame)
            except (ValueError, RecursionError):
                raise RuntimeError("invalid app server JSON") from None
            if not isinstance(value, dict):
                raise RuntimeError("invalid app server object")
            return value
        if len(buffered) >= MAX_FRAME:
            raise RuntimeError("app server frame too large")
        if not select.select([stream], [], [], remaining)[0]:
            raise TimeoutError("app server response deadline")
        chunk = os.read(stream.fileno(), min(65536, MAX_FRAME - len(buffered)))
        if not chunk:
            raise RuntimeError("app server exited")
        buffered.extend(chunk)


def probe(proc, work):
    buffered = bytearray()

    def call(i, method, params, *, expect_disabled=False):
        event = {"method": method, "params": params}
        if i is not None:
            event["id"] = i
        proc.stdin.write((json.dumps(event) + "\n").encode())
        if i is None:
            return
        deadline = time.monotonic() + 30
        while True:
            reply = read_frame(proc.stdout, buffered, deadline)
            if "id" not in reply and isinstance(reply.get("method"), str):
                continue
            if type(reply.get("id")) is not int or reply["id"] != i or "method" in reply:
                raise RuntimeError("unexpected app server response")
            if expect_disabled:
                error = reply.get("error")
                if (
                    "result" in reply
                    or not isinstance(error, dict)
                    or type(error.get("code")) is not int
                    or not isinstance(error.get("message"), str)
                    or "is disabled for MCP server" not in error["message"]
                    or "ctx_execute" not in error["message"]
                    or "context-mode" not in error["message"]
                ):
                    raise RuntimeError("expected explicit ctx_execute denial")
                return
            result = reply.get("result")
            if "error" in reply or not isinstance(result, dict):
                raise RuntimeError(f"app server failed: {method}")
            return result

    call(0, "initialize", {"clientInfo": {"name": "context-canary", "version": "1"}})
    call(None, "initialized", {})
    listed = call(1, "mcpServerStatus/list", {})
    expected = {
        "codebase-memory": {"check_index_coverage", "index_status", "list_projects", "search_graph", "trace_path"},
        "context-mode": {"ctx_index", "ctx_resume", "ctx_search", "ctx_stats"},
    }
    entries = listed.get("data")
    if not isinstance(entries, list) or listed.get("nextCursor") is not None:
        raise RuntimeError("incomplete MCP inventory")
    for entry in entries:
        if (
            not isinstance(entry, dict)
            or not isinstance(entry.get("name"), str)
            or entry.get("toolsError") is not None
            or not isinstance(entry.get("tools"), dict)
            or expected.pop(entry["name"], None) != set(entry["tools"])
        ):
            raise RuntimeError("unexpected MCP inventory")
    if expected:
        raise RuntimeError("missing MCP server")
    thread = call(
        2, "thread/start", {"cwd": str(work), "ephemeral": True, "approvalPolicy": "never", "sandbox": "read-only"}
    ).get("thread")
    if not isinstance(thread, dict) or not isinstance(thread.get("id"), str) or not thread["id"].strip():
        raise RuntimeError("invalid thread identity")
    for i, server, tool, arguments in [
        (
            3,
            "context-mode",
            "ctx_index",
            {"content": "## Canary\n\ncodex-native-marker café", "source": "synthetic:native"},
        ),
        (4, "context-mode", "ctx_search", {"queries": ["codex-native-marker"], "scope": "session"}),
        (5, "codebase-memory", "list_projects", {"format": "json"}),
        (6, "context-mode", "ctx_execute", {"language": "shell", "code": "printf should-not-run"}),
    ]:
        disabled = tool == "ctx_execute"
        result = call(
            i,
            "mcpServer/tool/call",
            {"threadId": thread["id"], "server": server, "tool": tool, "arguments": arguments},
            expect_disabled=disabled,
        )
        if disabled:
            print("Codex refused ctx_execute as configured", flush=True)
            continue
        content = result.get("content")
        if result.get("isError", False) is not False or not isinstance(content, list):
            raise RuntimeError(f"MCP tool failed: {tool}")
        if tool == "ctx_search" and not any(
            isinstance(block, dict)
            and block.get("type") == "text"
            and isinstance(block.get("text"), str)
            and "codex-native-marker café" in block["text"]
            for block in content
        ):
            raise RuntimeError("expected search marker missing")
        if tool == "list_projects":
            print("CBM list_projects succeeded", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--codex", type=pathlib.Path, help="Direct executable when Codex is installed through a home-bound shim"
    )
    parser.add_argument("--cbm", type=pathlib.Path, required=True)
    parser.add_argument("--context-server", type=pathlib.Path, required=True)
    args = parser.parse_args()
    cbm = args.cbm.resolve(strict=True)
    context_server = args.context_server.resolve(strict=True)
    node = pathlib.Path(
        subprocess.check_output(
            ["node", "-p", "process.execPath"],
            text=True,
            timeout=5,
        ).strip()
    ).resolve(strict=True)
    codex_command = str(args.codex.resolve(strict=True)) if args.codex else "codex"
    with tempfile.TemporaryDirectory(prefix="context-codex-") as temp:
        root = pathlib.Path(temp)
        home = root / "home"
        codex = home / ".codex"
        work = root / "fixture"
        codex.mkdir(parents=True)
        work.mkdir()
        (codex / "config.toml").write_text(f"""
[mcp_servers.codebase-memory]
command = {json.dumps(str(cbm))}
enabled_tools = ["list_projects", "index_status", "check_index_coverage", "search_graph", "trace_path"]

[mcp_servers.context-mode]
command = {json.dumps(str(node))}
args = {json.dumps([str(context_server), "--agent", "codex"])}
cwd = {json.dumps(str(work))}
enabled_tools = ["ctx_index", "ctx_search", "ctx_resume", "ctx_stats"]
""")
        env = {
            "PATH": os.pathsep.join((str(node.parent), os.environ["PATH"])),
            "HOME": str(home),
            "CODEX_HOME": str(codex),
            "XDG_CONFIG_HOME": str(home),
            "XDG_CACHE_HOME": str(home),
            "XDG_DATA_HOME": str(home),
        }
        with subprocess.Popen(
            [codex_command, "app-server", "--strict-config"],
            cwd=work,
            env=env,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=None,
            bufsize=0,
        ) as proc:
            try:
                probe(proc, work)
            finally:
                try:
                    proc.stdin.close()
                finally:
                    try:
                        status = proc.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        proc.kill()
                        proc.wait()
                        raise
            if status != 0:
                raise SystemExit(status)


if __name__ == "__main__":
    main()
