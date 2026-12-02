"""Run a local Codex MCP canary using verified artifacts and a disposable profile."""
import argparse
import json
import os
import pathlib
import select
import subprocess
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--codex", type=pathlib.Path, help="Direct executable when Codex is installed through a home-bound shim")
parser.add_argument("--cbm", type=pathlib.Path, required=True)
parser.add_argument("--context-server", type=pathlib.Path, required=True)
args = parser.parse_args()
cbm = args.cbm.resolve(strict=True)
context_server = args.context_server.resolve(strict=True)
node = pathlib.Path(subprocess.check_output(
    ["node", "-p", "process.execPath"], text=True, timeout=5,
).strip()).resolve(strict=True)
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
    env = {"PATH":os.pathsep.join((str(node.parent), os.environ["PATH"])),"HOME":str(home),"CODEX_HOME":str(codex),"XDG_CONFIG_HOME":str(home), "XDG_CACHE_HOME":str(home), "XDG_DATA_HOME":str(home)}
    with subprocess.Popen([codex_command,"app-server","--strict-config"], cwd=work, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=None, bufsize=0) as proc:
        def call(i,method,params):
            event = dict(method=method,params=params)
            if i is not None:
                event["id"] = i
            proc.stdin.write((json.dumps(event)+"\n").encode())
            if i is None: return
            while True:
                if not select.select([proc.stdout],[],[],30)[0]:
                    proc.kill()
                    raise TimeoutError(method)
                raw = proc.stdout.readline()
                if not raw: raise RuntimeError("app server exited")
                result = json.loads(raw)
                if result.get("id") == i:
                    if "error" in result: raise RuntimeError(result["error"])
                    return result["result"]
        try:
            call(0,"initialize",{"clientInfo":{"name":"context-canary","version":"1"}})
            call(None,"initialized",{})
            listed = call(1,"mcpServerStatus/list",{})
            assert {entry["name"]: sorted(entry["tools"]) for entry in listed["data"]} == {
                "codebase-memory": ["check_index_coverage", "index_status", "list_projects", "search_graph", "trace_path"],
                "context-mode": ["ctx_index", "ctx_resume", "ctx_search", "ctx_stats"],
            }
            thread = call(2,"thread/start",{"cwd":str(work),"ephemeral":True,"approvalPolicy":"never","sandbox":"read-only"})["thread"]["id"]
            for i, tool, args in [
                (3,"ctx_index",{"content":"## Canary\n\ncodex-native-marker café","source":"synthetic:native"}),
                (4,"ctx_search",{"queries":["codex-native-marker"],"scope":"session"}),
            ]:
                result = call(i,"mcpServer/tool/call",{"threadId":thread,"server":"context-mode","tool":tool,"arguments":args})
                assert not result["isError"], result
                if tool == "ctx_search":
                    assert any("codex-native-marker café" in block.get("text", "") for block in result["content"]), result
            result = call(5,"mcpServer/tool/call",{"threadId":thread,"server":"codebase-memory","tool":"list_projects","arguments":{"format":"json"}})
            assert not result["isError"], result
            print("CBM list_projects succeeded", flush=True)
            try:
                result = call(6,"mcpServer/tool/call",{"threadId":thread,"server":"context-mode","tool":"ctx_execute","arguments":{"language":"shell","code":"printf should-not-run"}})
            except RuntimeError as error:
                assert "is disabled for MCP server" in str(error), error
                print("Codex refused ctx_execute as configured", flush=True)
            else:
                raise AssertionError(f"Expected a Codex tool-disabled error: {result}")
        finally:
            proc.stdin.close()
            try:
                status = proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
                raise
        if status != 0:
            raise SystemExit(status)
