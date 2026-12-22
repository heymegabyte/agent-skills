#!/usr/bin/env python3
"""Verify the combined scheduled Codex profile against a disposable local remote."""

import argparse
import hashlib
import json
import os
import re
import secrets
import shlex
import shutil
import signal
import socket
import stat
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

import fleet


def execute(*argv, cwd=None, env=None):
    return subprocess.check_output(argv, cwd=cwd, env=env, timeout=25, stderr=subprocess.DEVNULL)


def read_regular(path, limit, *, private=False):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_size > limit:
            raise ValueError("Expected a bounded regular file")
        if private and (info.st_uid != os.getuid() or info.st_mode & 0o077):
            raise ValueError("Expected a private host configuration")
        data = stream.read(limit + 1)
        if len(data) > limit:
            raise ValueError("File grew beyond its byte limit")
        return data


def private_config(path):
    config = json.loads(read_regular(path, 16384, private=True))
    if not isinstance(config, dict):
        raise ValueError("Expected a configuration object")
    return config


def prepare_gateway(root, host, env):
    installed = Path.home() / ".local/share/emdash-graph-fleet"
    gateway = private_config(installed / "openclaw.json")
    harness = private_config(installed / "graph-harness.json")
    for key, directory in {
        "admissionRoot": "admissions",
        "stateRoot": "durable",
        "socketRoot": "endpoints",
        "logRoot": "logs",
    }.items():
        path = root / directory
        path.mkdir(mode=0o700)
        harness[key] = str(path)
    state = root / "gateway-state"
    workspace = root / "gateway-workspace"
    state.mkdir(mode=0o700)
    workspace.mkdir(mode=0o700)
    profile = Path(host["profile"]).resolve(strict=True)
    if profile.parent != installed or (profile / ".codex/auth.json").exists():
        raise ValueError("Expected an independent credential-free Codex profile")
    harness["profileRoot"] = str(profile)
    harness["protectedRoots"].append(str(state))
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
    gateway["gateway"] = {
        "mode": "local",
        "bind": "loopback",
        "port": port,
        "auth": {"mode": "token", "token": secrets.token_hex(32)},
    }
    gateway["agents"]["defaults"]["workspace"] = str(workspace)
    for file, config in [("gateway.json", gateway), ("harness.json", harness)]:
        (root / file).write_text(json.dumps(config))
        (root / file).chmod(0o600)
    sdk = root / "sdk.mjs"
    rpc = Path(host["gatewayRpc"]).resolve(strict=True)
    sdk.write_text("export { n as callGatewayFromCli } from " + json.dumps(rpc.as_uri()) + ";\n")
    env.update(
        OPENCLAW_CONFIG_PATH=str(root / "gateway.json"),
        OPENCLAW_STATE_DIR=str(state),
        EMDASH_GRAPH_HARNESS_CONFIG=str(root / "harness.json"),
    )
    return port, {
        "graphBinary": harness["graphBinary"],
        "graphVersion": "0.12.1",
        "paths": ["src/canary.ts"],
        "ownedPaths": ["src/canary.ts"],
        "checks": [["git", "diff", "--exit-code"]],
        **{key: harness[key] for key in ("admissionRoot", "stateRoot", "logRoot")},
        "gatewaySdk": str(sdk),
        "gatewayUrl": f"ws://127.0.0.1:{port}",
        "agentId": "main",
        "model": "codex",
    }


def prepare_repository(root, repository):
    remote = root / "remote.git"
    repo = root / "ai/repos" / repository.split("/")[-1]
    repo.parent.mkdir(parents=True, mode=0o700)
    execute("git", "init", "-q", "--bare", "-b", "main", remote)
    execute("git", "clone", "-q", remote, repo)
    (repo / "src").mkdir()
    (repo / ".claude/commands").mkdir(parents=True)
    symbol = "scheduledCodexMarker" + secrets.token_hex(5)
    marker = "concealed-rtk-" + secrets.token_hex(8)
    (repo / "src/canary.ts").write_text(f"export function {symbol}() {{ return 42; }}\n")
    rows = [f"RTK fixture row {n:03} with retained evidence" for n in range(1, 190)]
    rows[-2] = "RTK fixture " + marker
    (repo / "context-fixture.txt").write_text("\n".join(rows) + "\n")
    (
        repo / ".claude/commands/run-the-loop.md"
    ).write_text("""This is a read-only disposable canary. Do only these actions.
1. Call the guarded graph query with tool get_architecture, paths ["src/canary.ts"], args {}. Record the full indexed entry point.
2. Call Context Mode ctx_stats and record the result.
3. Run "$HOME/.local/bin/rtk" rg -nH -- RTK context-fixture.txt once. Use the emitted hash to run "$HOME/.local/bin/rtk" recall --full HASH | sha256sum with pipefail. Use recall with --grep concealed-rtk- to retrieve the hidden marker. Do not rerun ripgrep or read the fixture directly.
4. Write the required JSON report to the exact path in the prompt. Set completionState to "complete", majorActions to ["Verified the combined Codex context workflow"], and tests to objects with command, status, and evidence strings. Include the full graph entry point, Context Mode result, recalled marker and SHA-256 of full recall. Report only four fixture checks. Use command labels "graph", "context", "preview", and "recall" respectively for graph, Context Mode, RTK preview, and exact recall. Use status "passed" for each successful check. Do not run gh or perform product verification. Leave the checkout and remote unchanged.
""")
    execute("git", "add", ".", cwd=repo)
    execute(
        "git",
        "-c",
        "user.name=Context Canary",
        "-c",
        "user.email=canary@example.invalid",
        "commit",
        "-qm",
        "Seed disposable Codex context canary",
        cwd=repo,
    )
    execute("git", "push", "-q", "origin", "main", cwd=repo)
    seed = execute("git", "rev-parse", "HEAD", cwd=repo).decode().strip()
    raw = execute("rg", "-nH", "--", "RTK", "context-fixture.txt", cwd=repo)
    return remote, seed, symbol, marker, hashlib.sha256(raw).hexdigest(), len(raw)


NATIVE_CHECKS = ("graph", "context", "preview", "fullRecall", "diagnostic")


def successful_event(event):
    for field in ("exit_code", "exitCode"):
        if field in event and (type(event[field]) is not int or event[field] != 0):
            return False
    return (
        event.get("status", "completed") in ("completed", "success")
        and event.get("isError", False) is False
        and event.get("error") is None
    )


def matches_marker(text, marker):
    return re.search(rf"(?<![\w-]){re.escape(marker)}(?![\w-])", text) is not None


def successful_output(output):
    if isinstance(output, str) and output.lstrip().startswith(("{", "[")):
        try:
            output = json.loads(output)
        except ValueError:
            # Native plain-text diagnostics may start with a bracketed tool name.
            return bool(re.match(r"^\[[A-Za-z0-9_-]+\] ", output))
        except RecursionError:
            return False
    items = output if isinstance(output, list) else [output]
    return all(isinstance(item, str) or (isinstance(item, dict) and successful_event(item)) for item in items)


def recall_modes(call, preview_hash):
    """Recognize the two prescribed RTK invocations without executing shell input."""
    for command in re.split(r"[;|&\n]", call):
        try:
            words = shlex.split(command, comments=True)
        except ValueError:
            continue
        if len(words) < 3 or Path(words[0]).name != "rtk" or words[1] != "recall":
            continue
        args = words[2:]
        if args in (["--full", preview_hash], [preview_hash, "--full"]):
            yield "full"
        if args in ([preview_hash, "--grep", "concealed-rtk-"], ["--grep", "concealed-rtk-", preview_hash]):
            yield "diagnostic"


def trace_observation(data, symbol, marker, digest):
    checks = dict.fromkeys(NATIVE_CHECKS, False)
    calls = {}
    started, finished = set(), set()
    preview_hash = None
    for line in data.splitlines():
        try:
            row = json.loads(line)
        except (ValueError, RecursionError):
            continue
        payload = row.get("payload") if isinstance(row, dict) else None
        if not isinstance(payload, dict):
            continue
        key = payload.get("call_id")
        kind = payload.get("type")
        if not isinstance(key, str) or not key.strip():
            continue
        if kind in ("custom_tool_call", "function_call"):
            if key in started or key in finished:
                return dict.fromkeys(NATIVE_CHECKS, False)
            started.add(key)
            if not successful_event(payload):
                continue
            args = payload.get("input", payload.get("arguments", ""))
            if isinstance(args, str):
                command = args
                if args.lstrip().startswith("{"):
                    try:
                        decoded = json.loads(args)
                    except (ValueError, RecursionError):
                        continue
                    if isinstance(decoded, dict) and isinstance(decoded.get("cmd"), str):
                        command = decoded["cmd"]
                calls[key] = (kind + "_output", str(payload.get("name", "")) + " " + args, command)
            continue
        if kind not in ("custom_tool_call_output", "function_call_output"):
            continue
        if key in finished:
            return dict.fromkeys(NATIVE_CHECKS, False)
        finished.add(key)
        if key not in calls or kind != calls[key][0]:
            continue
        _, call, command = calls.pop(key)
        output = payload.get("output", "")
        if not successful_event(payload) or not successful_output(output):
            continue
        text = output if isinstance(output, str) else json.dumps(output)
        if re.search(r'"isError"\s*:\s*true|Process exited with code (?!0\b)-?\d+', text):
            continue
        checks["graph"] |= "query_checkpoint_graph" in call and matches_marker(text, symbol)
        checks["context"] |= (
            "ctx_stats" in call
            and (matches_marker(text, "Ready") or matches_marker(text, "all-time"))
            and not re.search(r"(?i)\bnot\s+ready\b", text)
        )
        if re.search(r"\brg\s+-nH\b", call) and "context-fixture.txt" in call:
            hint = re.search(r"\brtk recall ([a-f0-9]{16})\b", text)
            if not hint or marker in text or preview_hash is not None:
                return dict.fromkeys(NATIVE_CHECKS, False)
            preview_hash = hint[1]
            checks["preview"] = True
        if not preview_hash:
            continue
        for mode in recall_modes(command, preview_hash):
            if mode == "full":
                checks["fullRecall"] |= bool(re.search(rf"\b{digest}\b", text))
            else:
                checks["diagnostic"] |= matches_marker(text, marker)
    return checks


def observe_native(logs, stop, observations, symbol, marker, digest):
    # The worker removes its temporary home on exit. Keep the strongest single
    # trace per run, never a union of evidence from different sessions.
    seen = {}
    latest = {}
    while True:
        final = stop.is_set()
        for trace in logs.glob("*/home-*/.codex/sessions/*/*/*/*.jsonl"):
            run_id = trace.relative_to(logs).parts[0]
            try:
                if trace.resolve() != trace:
                    raise ValueError("Unexpected trace link")
                info = trace.stat()
                signature = (info.st_ino, info.st_mtime_ns, info.st_size)
                if seen.get(trace) == signature:
                    continue
                data = read_regular(trace, 16 * 1024 * 1024)
                checks = trace_observation(data, symbol, marker, digest)
                seen[trace] = signature
            except FileNotFoundError:
                # The worker removes its home when the turn exits.
                continue
            except (OSError, ValueError, RuntimeError):
                seen.pop(trace, None)
                checks = dict.fromkeys(NATIVE_CHECKS, False)
            latest[trace] = (run_id, checks)
        if final:
            for run_id, checks in latest.values():
                if run_id not in observations or sum(checks.values()) > sum(observations[run_id].values()):
                    observations[run_id] = checks
            return
        stop.wait(0.3)


def validate_canary_report(report, symbol, marker, digest):
    tests = report.get("tests")
    if report.get("completionState") != "complete" or not isinstance(tests, list) or len(tests) != 4:
        raise ValueError("Expected four completed fixture checks")
    commands = {}
    for check in tests:
        if (
            not isinstance(check, dict)
            or check.get("status") != "passed"
            or not isinstance(check.get("command"), str)
            or not check["command"].strip()
            or not isinstance(check.get("evidence"), str)
            or not check["evidence"].strip()
            or type(check.get("exit_code", 0)) is not int
            or check.get("exit_code", 0) != 0
        ):
            raise ValueError("Missing successful fixture evidence")
        commands[check["command"].strip()] = check["evidence"]
    if (
        set(commands) != {"graph", "context", "preview", "recall"}
        or not matches_marker(commands["graph"], symbol)
        or not matches_marker(commands["recall"], marker)
        or not re.search(rf"\b{digest}\b", commands["recall"])
    ):
        raise ValueError("Fixture report does not match the scheduled observation")


def cleanup_graph(root, plan, report, gateway_stopped):
    run_id = report.get("gatewayRunId")
    outer_id = report.get("runId")
    repo = report.get("project")
    if (
        not gateway_stopped
        or report.get("status") not in ("success", "failure")
        or type(report.get("runtimeExitCode")) is not int
        or not report.get("endedAt")
        or report.get("failureCategory") in ("timeout", "lease-timeout")
        or report.get("workerOutcome") not in (None, "terminal")
        or not isinstance(run_id, str)
        or not re.fullmatch(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", run_id)
        or not isinstance(outer_id, str)
        or not re.fullmatch(r"[A-Za-z0-9._-]+", outer_id)
        or outer_id in (".", "..")
        or not isinstance(repo, str)
        or not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repo)
        or repo.split("/")[-1] in (".", "..")
        or any((root / "logs" / run_id).glob("home-*"))
    ):
        return "retained-unproven"

    worktree = root / "ai/worktrees" / repo.split("/")[-1] / outer_id
    request = private_config(root / "ai/logs" / outer_id / "graph-request.json")
    if (
        request.get("runId") != run_id
        or request.get("repoId") != repo
        or request.get("checkout") != str(worktree)
        or worktree.resolve() != worktree
    ):
        return "retained-unproven"
    name = "fleet_" + run_id.replace("-", "")

    def cli(*args):
        result = json.loads(execute(plan["graphBinary"], "cli", "--quiet", "--json", *args))
        if not isinstance(result, dict) or result.get("isError", False) is not False:
            raise ValueError("Codebase Memory cleanup call failed")
        return result

    def projects():
        content = cli("list_projects", "--format", "json").get("structuredContent")
        rows = content.get("projects") if isinstance(content, dict) else None
        if not isinstance(rows, list) or any(
            not isinstance(row, dict) or not isinstance(row.get("name"), str) for row in rows
        ):
            raise ValueError("Invalid graph project inventory")
        return [row for row in rows if row["name"] == name]

    candidates = projects()
    if not candidates:
        return "absent"
    if len(candidates) != 1 or candidates[0].get("root_path") != str(worktree):
        return "retained-mismatch"
    cli("delete_project", "--project", name)
    if projects():
        raise ValueError("Disposable graph remains after deletion")
    return "removed"


def canary(repository, receipt):
    fleet.project(repository)
    host = private_config(Path.home() / ".local/share/emdash-graph-fleet/codex-runner-canary.json")
    node = shutil.which("node")
    if not node:
        raise ValueError("Node is unavailable")
    executable = Path(host["openclaw"]).resolve(strict=True)
    with tempfile.TemporaryDirectory(prefix="codex-runner-", dir="/tmp") as temporary:
        root = Path(temporary).resolve()
        env = dict(os.environ, AI_HOME=str(root / "ai"), PYTHONPATH=str(fleet.ROOT / "control-plane"))
        port, plan = prepare_gateway(root, host, env)
        remote, seed, symbol, marker, digest, raw_bytes = prepare_repository(root, repository)
        (root / "plan.json").write_text(json.dumps(plan))
        receipt["stage"] = "gateway-health"
        with (root / "gateway.log").open("wb") as log:
            gateway = subprocess.Popen(
                [node, executable, "gateway", "run"], env=env, stdout=log, stderr=log, start_new_session=True
            )
            try:
                for _ in range(60):
                    if gateway.poll() is not None:
                        raise RuntimeError("Disposable gateway exited before readiness")
                    try:
                        with urllib.request.urlopen(f"http://127.0.0.1:{port}/healthz", timeout=0.5) as response:
                            if response.status == 200:
                                break
                    except OSError:
                        time.sleep(0.35)
                else:
                    raise TimeoutError("Disposable gateway readiness expired")
                health = json.loads(execute(node, executable, "gateway", "health", "--json", env=env))
                if health.get("ok") is not True:
                    raise ValueError("Gateway authenticated health failed")

                receipt["stage"] = "scheduled-turn"
                stop = threading.Event()
                observations = {}
                observer = threading.Thread(
                    target=observe_native, args=(root / "logs", stop, observations, symbol, marker, digest)
                )
                observer.start()
                try:
                    with (root / "scheduler.log").open("wb") as output:
                        result = subprocess.run(
                            [
                                sys.executable,
                                str(fleet.ROOT / "control-plane/fleet.py"),
                                "run",
                                "--repository",
                                repository,
                                "--output",
                                str(root / "result"),
                                "--runtime",
                                "codex",
                                "--graph-plan",
                                str(root / "plan.json"),
                                "--timeout",
                                "240",
                                "--message",
                                "Do only the read-only Codex canary in .claude/commands/run-the-loop.md.",
                            ],
                            env=env,
                            stdout=output,
                            stderr=output,
                            timeout=315,
                        )
                finally:
                    stop.set()
                    observer.join()
            finally:
                gateway.terminate()
                try:
                    gateway.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    gateway.kill()
                    gateway.wait()
        report = json.loads((root / "result/run.json").read_text())
        run_id = report.get("gatewayRunId")
        if isinstance(run_id, str) and re.fullmatch(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", run_id):
            receipt["gatewayRunId"] = run_id
        receipt["runtimeExitCode"] = report.get("runtimeExitCode")
        observed = observations.get(receipt.get("gatewayRunId"), dict.fromkeys(NATIVE_CHECKS, False))
        receipt["native"] = observed
        try:
            receipt["graphCleanup"] = cleanup_graph(root, plan, report, gateway.poll() is not None)
        except (OSError, ValueError, KeyError, subprocess.SubprocessError):
            receipt["graphCleanup"] = "error"
        failure_category = report.get("failureCategory")
        if failure_category in (
            "lease-timeout",
            "timeout",
            "completion-evidence",
            "uncommitted-work",
            "commit-lineage",
            "publication-conflict",
            "authentication",
            "execution",
            "no-op",
        ):
            receipt["failureCategory"] = failure_category
        if result.returncode != 0 or report.get("status") != "success" or report.get("runtimeExitCode") != 0:
            raise ValueError("Scheduled canary failed")
        receipt["stage"] = "evidence"
        if receipt["graphCleanup"] not in ("removed", "absent"):
            raise ValueError("Disposable graph cleanup was not verified")
        checkout = root / "ai/worktrees" / repository.split("/")[-1] / report["runId"]
        if (
            report["project"] != repository
            or fleet.graph_call_evidence(Path(plan["admissionRoot"]), run_id, "codex", repository, checkout) is None
        ):
            raise ValueError("Scheduled graph receipt mismatch")
        validate_canary_report(report, symbol, marker, digest)
        if not all(observed.values()):
            raise ValueError("Native Context Mode or full recall evidence is missing")
        actual = execute("git", "-C", remote, "rev-parse", "main").decode().strip()
        if seed != actual or report["baseCommit"] != seed or report["resultCommit"] != seed:
            raise ValueError("Disposable Git remote changed")
        return {
            "state": "verified",
            "gatewayRunId": run_id,
            "runtimeExitCode": 0,
            "durationSeconds": report["durationSeconds"],
            "native": observed,
            "hostGraphReceiptMatched": True,
            "remoteUnchanged": True,
            "graphCleanup": receipt["graphCleanup"],
            "fullRecallBytes": raw_bytes,
            "fullRecallSha256": digest,
        }


def stop_on_termination(signum, _frame):
    raise SystemExit(128 + signum)


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, stop_on_termination)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repository", required=True)
    args = parser.parse_args()
    os.umask(0o077)
    receipt = {"state": "degraded", "stage": "host-configuration"}
    try:
        print(json.dumps(canary(args.repository, receipt)))
    except (OSError, ValueError, RuntimeError, KeyError, subprocess.SubprocessError) as error:
        receipt["errorType"] = type(error).__name__
        print(json.dumps(receipt))
        raise SystemExit(1) from None
