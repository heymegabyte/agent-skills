#!/usr/bin/env python3
"""Probe the pinned RTK CLI in disposable settings and report observed behavior."""

import argparse
import itertools
import json
import math
import os
import re
import runpy
import shlex
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from rtk_artifacts import (
    LIFETIME_SECONDS,
    MAX_ARTIFACTS,
    MAX_RECOVERY_JOURNAL_BYTES,
    RECOVERY_JOURNAL,
    Artifacts,
    create_run,
    prune_runs,
)
from rtk_output import present


def _report_value(payload):
    """Return a parsed report, distinguishing malformed data from JSON null."""

    def unique_fields(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("duplicate report field")
        return result

    def finite_number(token):
        number = float(token)
        if not math.isfinite(number):
            raise ValueError("non-finite report number")
        return number

    try:
        return json.loads(
            payload, object_pairs_hook=unique_fields, parse_float=finite_number, parse_constant=finite_number
        )
    except (ValueError, RecursionError):
        return _INVALID_REPORT


_INVALID_REPORT = object()


def _report_object(payload):
    report = _report_value(payload)
    return report if isinstance(report, dict) else {}


def _matches_report(result, expected):
    # Preserve type differences such as true, 1 and 1.0 in nested structures.
    return result is not _INVALID_REPORT and json.dumps(result, sort_keys=True) == json.dumps(expected, sort_keys=True)


def _git_fixture_env(root):
    # Git hooks export GIT_DIR, GIT_WORK_TREE and GIT_INDEX_FILE to children.
    # Supplying only fixture settings keeps init, config and commits local.
    return {
        "HOME": str(root),
        "PATH": os.defpath,
        "LC_ALL": "C",
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_CONFIG_GLOBAL": os.devnull,
        "RTK_DB_PATH": str(root / "tracking.db"),
        "XDG_CONFIG_HOME": str(root / "config"),
        "XDG_DATA_HOME": str(root / "data"),
    }


def probe(binary, root, expected_version):
    profile = root / "claude"
    profile.mkdir()
    settings = profile / "settings.json"
    env = {
        "HOME": str(root),
        "CLAUDE_CONFIG_DIR": str(profile),
        "XDG_CONFIG_HOME": str(root / "config"),
        "XDG_DATA_HOME": str(root / "data"),
        "XDG_CACHE_HOME": str(root / "cache"),
        "RTK_DB_PATH": str(root / "tracking.db"),
        "GIT_CONFIG_NOSYSTEM": "1",
        "PATH": os.defpath,
        "LC_ALL": "C",
    }

    def run(argv, *, cwd=root, payload=None):
        return subprocess.run(argv, cwd=cwd, env=env, input=payload, capture_output=True, timeout=10)

    version = run([binary, "--version"])
    if (version.returncode, version.stdout.strip()) != (0, f"rtk {expected_version}".encode()):
        raise ValueError(f"expected RTK {expected_version}")

    command = "git status --short"
    candidate = b"rtk git status --short"
    checks = []
    for decision, status, output in (
        ("unconfigured", 3, candidate),
        ("allow", 0, candidate),
        ("ask", 3, candidate),
        ("deny", 2, b""),
    ):
        permissions = {} if decision == "unconfigured" else {decision: ["Bash(git status:*)"]}
        settings.write_text(json.dumps({"permissions": permissions}))
        result = run([binary, "rewrite", "--", command])
        checks.append(
            {
                "case": f"rewrite-{decision}",
                "exit": result.returncode,
                "candidate": result.stdout.decode("utf-8", errors="replace"),
                "stderr_present": bool(result.stderr),
                "passed": (result.returncode, result.stdout.strip()) == (status, output),
            }
        )

    settings.write_text("{}")
    for name, original, expected in (
        ("redirect", "git status > status.txt", (1, b"")),
        ("kill-switch-prefix", "RTK_DISABLED=1 git status", (1, b"")),
        ("unknown", "printf test", (1, b"")),
    ):
        result = run([binary, "rewrite", "--", original])
        checks.append(
            {
                "case": name,
                "exit": result.returncode,
                "passed": (result.returncode, result.stdout.strip()) == expected,
            }
        )

    for name, original, mode, expected in (
        ("codex-candidate", command, "default", {"command": "rtk git status --short"}),
        ("codex-redirect", "git status > status.txt", "default", None),
        ("codex-unknown-mode", command, "unknown", None),
    ):
        payload = json.dumps(
            {
                "hook_event_name": "PreToolUse",
                "tool_name": "Bash",
                "permission_mode": mode,
                "tool_input": {"command": original},
            }
        ).encode()
        result = run([binary, "hook", "codex"], payload=payload)
        response = _report_value(result.stdout) if result.stdout else {}
        specific = response.get("hookSpecificOutput", {}) if isinstance(response, dict) else None
        hook = specific if isinstance(specific, dict) else {}
        checks.append(
            {
                "case": name,
                "exit": result.returncode,
                "decision": hook.get("permissionDecision"),
                "passed": result.returncode == 0
                and isinstance(specific, dict)
                and hook.get("updatedInput") == expected
                and hook.get("permissionDecision") == ("allow" if expected else None),
            }
        )

    project = root / "gemini-project"
    project_settings = project / ".gemini/settings.json"
    project_settings.parent.mkdir(parents=True)
    project_settings.write_text(json.dumps({"tools": {"allowed": ["run_shell_command(git status)"]}}))
    global_settings = root / ".gemini/settings.json"
    global_settings.parent.mkdir()
    gemini_candidate = {"tool_input": {"command": candidate.decode()}}
    for name, original, expected, settings_text in (
        ("gemini-candidate", command, gemini_candidate, None),
        ("gemini-redirect", "git status > status.txt", None, None),
        ("gemini-untrusted-project", command, gemini_candidate, '{"security":{"folderTrust":{"enabled":true}}}'),
        ("gemini-malformed-global-settings", command, gemini_candidate, '{"security":'),
    ):
        if settings_text is not None:
            global_settings.write_text(settings_text)
        payload = json.dumps(
            {
                "tool_name": "run_shell_command",
                "tool_input": {"command": original},
            }
        ).encode()
        result = run([binary, "hook", "gemini"], cwd=project if settings_text is not None else root, payload=payload)
        hook = _report_object(result.stdout)
        checks.append(
            {
                "case": name,
                "exit": result.returncode,
                "decision": hook.get("decision"),
                "passed": result.returncode == 0
                and hook.get("decision") == "ask_user"
                and hook.get("hookSpecificOutput") == expected,
            }
        )

    repo = root / "repo"
    repo.mkdir()
    if run(["git", "init", "-q"], cwd=repo).returncode:
        raise ValueError("could not initialize the disposable Git fixture")
    (repo / "é note.txt").write_text("fixture\n", encoding="utf-8")
    args = ["git", "status", "--porcelain=v1", "-z"]
    raw = run(args, cwd=repo)
    bypass = run([binary, "bypass", *args], cwd=repo)
    checks.append(
        {
            "case": "bypass-nul-unicode",
            "exit": bypass.returncode,
            "stdout_bytes": len(bypass.stdout),
            "passed": raw.returncode == 0
            and b"\xc3\xa9 note.txt\x00" in raw.stdout
            and (raw.returncode, raw.stdout, raw.stderr) == (bypass.returncode, bypass.stdout, bypass.stderr),
        }
    )
    for name, args, expected in (
        ("no-match", ["grep", "absent-pattern", "é note.txt"], 1),
        ("git-failure", ["git", "show", "absent-revision"], 128),
    ):
        raw = run(args, cwd=repo)
        bypass = run([binary, "bypass", *args], cwd=repo)
        checks.append(
            {
                "case": name,
                "exit": bypass.returncode,
                "passed": raw.returncode == expected
                and (raw.returncode, raw.stdout, raw.stderr) == (bypass.returncode, bypass.stdout, bypass.stderr),
            }
        )
    return checks


def probe_accounting(binary, root):
    """Check independent gain totals for overlapping invocations."""
    repo = root / "repo"

    def lane(index):
        profile = root / f"lane-{index}"
        profile.mkdir(mode=0o700)
        database = profile / "rtk.db"
        env = {
            "HOME": str(profile),
            "XDG_CONFIG_HOME": str(profile / "config"),
            "RTK_DB_PATH": str(database),
            "PATH": os.defpath,
            "GIT_CONFIG_NOSYSTEM": "1",
            "LC_ALL": "C",
        }

        def invoke(*args):
            return subprocess.run([binary, *args], cwd=repo, env=env, capture_output=True, timeout=10, check=True)

        invoke("git", "status")
        gain = _report_object(invoke("gain", "--all", "--format", "json").stdout)
        return database.is_file() and _fixture_counts(gain.get("summary"), total_commands=1)

    with ThreadPoolExecutor(max_workers=8) as executor:
        verified = sum(executor.map(lane, range(30)))
    return {
        "case": "independent-accounting",
        "lanes": 30,
        "max_concurrent": 8,
        "verified": verified,
        "passed": verified == 30,
    }


def probe_parallel_recovery(binary, root):
    shared = root / "parallel-recovery"

    def lane(index):
        store = Artifacts(create_run(shared, os.getpid()))
        raw = "".join(f"fixture.txt:{line + 1}:NEEDLE worker {index} match {line}\n" for line in range(250)).encode()
        diagnostics = []
        output, classification = present(
            "rg -nH -- NEEDLE fixture.txt",
            raw,
            exit_code=0,
            truncated=False,
            binary=binary,
            retain=store.retain,
            diagnose=diagnostics.append,
        )
        reference = re.search(rb"Raw output artifact: ([a-f0-9]{32})", output)
        if classification != "filtered" or reference is None:
            return store, None, False, diagnostics
        artifact = reference[1].decode()
        return store, artifact, store.recover(artifact) == raw, diagnostics

    with ThreadPoolExecutor(max_workers=8) as executor:
        lanes = list(executor.map(lane, range(30)))
    attempted = denied = 0
    for (store, _, _, _), (_, foreign_reference, _, _) in itertools.permutations(lanes, 2):
        if foreign_reference is None:
            continue
        attempted += 1
        try:
            store.recover(foreign_reference)
        except FileNotFoundError:
            denied += 1
    verified = sum(passed for _, _, passed, _ in lanes)
    distinct = len({store.directory for store, _, _, _ in lanes})
    expected_checks = len(lanes) * (len(lanes) - 1)
    isolated = denied == attempted if attempted else None
    degradation_reasons = Counter(reason for _, _, _, diagnostics in lanes for reason in diagnostics)
    return {
        "case": "parallel-recovery",
        "lanes": len(lanes),
        "max_concurrent": 8,
        "verified": verified,
        "distinct_stores": distinct,
        "cross_run_isolated": isolated,
        "cross_run_checks_attempted": attempted,
        "cross_run_checks_denied": denied,
        "degradation_reasons": degradation_reasons,
        "passed": verified == distinct == len(lanes) and attempted == denied == expected_checks,
    }


def probe_adapter_recovery_ownership(binary, root):
    store = Artifacts(root / "adapter-owned-recovery")
    tracking_db = root / "unexpected-native-tracking.db"
    recall_db = root / "unexpected-native-recall.db"
    tee_dir = root / "unexpected-native-tee"
    shim = root / "rtk-recovery-probe"
    shim.write_text(
        "#!/bin/sh\n"
        f"export RTK_DB_PATH={shlex.quote(str(tracking_db))}\n"
        f"export RTK_RECALL_DB={shlex.quote(str(recall_db))}\n"
        f"export RTK_TEE_DIR={shlex.quote(str(tee_dir))}\n"
        f'exec {shlex.quote(str(binary))} "$@"\n'
    )
    shim.chmod(0o700)
    raw = "".join(f"fixture.txt:{line + 1}:NEEDLE match {line}\n" for line in range(250)).encode()
    output, classification = present(
        "rg -nH -- NEEDLE fixture.txt",
        raw,
        exit_code=0,
        truncated=False,
        binary=shim,
        retain=store.retain,
    )
    reference = re.search(rb"Raw output artifact: ([a-f0-9]{32})", output)
    return {
        "case": "adapter-recovery-ownership",
        "passed": (
            classification == "filtered"
            and reference is not None
            and store.recover(reference[1].decode()) == raw
            and b"rtk recall " not in output
            and not recall_db.exists()
            and not tracking_db.exists()
            and (not tee_dir.exists() or not any(tee_dir.iterdir()))
        ),
    }


def vitest_fixture():
    return (
        "\n RUN  v3.2.0 /repo\n"
        + "".join(f" ✓ src/test-{i}.test.ts (1 test) 4ms\n" for i in range(100))
        + "\n Test Files  100 passed (100)\n      Tests  100 passed (100)\n   Duration  1.05s\n"
    ).encode()


def probe_recovery_retention_limit(binary, root):
    store = Artifacts(root / "full-recovery-store")
    names = [f"{index:032x}" for index in range(MAX_ARTIFACTS)]
    flags = os.O_CREAT | os.O_EXCL | os.O_WRONLY
    for name in names:
        with os.fdopen(os.open(store.directory / name, flags, 0o600), "wb") as artifact:
            artifact.write(b"prior output")
    raw = vitest_fixture()
    diagnostics = []
    options = {
        "exit_code": 0,
        "truncated": False,
        "binary": binary,
        "retain": store.retain,
        "diagnose": diagnostics.append,
    }
    command = "pnpm exec vitest run"
    full = present(command, raw, **options)
    count_unchanged = sum(path.is_file() for path in store.directory.iterdir() if path.name != ".lock") == MAX_ARTIFACTS
    expired = store.directory / names[0]
    stale = time.time() - LIFETIME_SECONDS - 60
    os.utime(expired, (stale, stale))
    try:
        store.recover(names[0])
    except OSError as error:
        expiry_detected = "expired" in str(error)
    else:
        expiry_detected = False
    output, status = present(command, raw, **options)
    reference = re.search(rb"Raw output artifact: ([a-f0-9]{32})", output)
    return {
        "case": "recovery-retention-limit",
        "cap": MAX_ARTIFACTS,
        "expiry_detected": expiry_detected,
        "passed": full == (raw, "degraded")
        and count_unchanged
        and expiry_detected
        and diagnostics == ["storage-unavailable"]
        and not expired.exists()
        and status == "filtered"
        and reference is not None
        and store.recover(reference[1].decode()) == raw,
    }


def probe_recovery_pruning(root):
    directory = root / "recovery-pruning"
    with subprocess.Popen(["/bin/sh", "-c", "exit 0"]) as former:
        former.wait(timeout=3)
        stale = create_run(directory, former.pid)
        fresh = create_run(directory, former.pid)
    active = create_run(directory, os.getpid())
    old_time = time.time() - LIFETIME_SECONDS - 60
    for store in (stale, active):
        Artifacts(store).retain(b"private prior result")
        Artifacts(store).record_recovery(20)
        for path in (*store.iterdir(), store):
            os.utime(path, (old_time, old_time))

    removed = prune_runs(directory)
    return {
        "case": "recovery-pruning",
        "removed": removed,
        "passed": removed == 1 and not stale.exists() and fresh.is_dir() and active.is_dir(),
    }


def probe_recovery_cli(root):
    script = Path(__file__).with_name("rtk-recover.py")
    missing = root / "missing-recovery"
    store = Artifacts(root / "recover-cli-store")
    selected = b"exact raw output\x00\xff\r\nexact trailing output"
    raw = b"unrelated line\n" + selected
    reference = store.retain(raw)

    def recover(directory, *options):
        return subprocess.run(
            [sys.executable, script, "--store", str(directory), *options, reference], capture_output=True, timeout=5
        )

    def stats(directory):
        return subprocess.run([sys.executable, script, "--stats-store", str(directory)], capture_output=True, timeout=5)

    unknown = stats(store.directory)
    absent = recover(missing)
    untouched = not missing.exists()
    intact = recover(store.directory)
    repeated = recover(store.directory)
    subset = recover(store.directory, "--contains", "exact")
    empty = recover(store.directory, "--contains", "absent")
    invalid = recover(store.directory, "--contains", "")
    totals = {"observed_retrievals": 4, "observed_returned_bytes": len(raw) * 2 + len(selected)}
    stale = time.time() - LIFETIME_SECONDS - 60
    os.utime(store.directory / reference, (stale, stale))
    expired = recover(store.directory)
    observed = stats(store.directory)
    journal = store.directory / RECOVERY_JOURNAL
    expected_journal = f"{len(raw)}\n{len(raw)}\n{len(selected)}\n0\n".encode()
    private_journal = journal.stat().st_mode & 0o777 == 0o600 and journal.read_bytes() == expected_journal
    metrics = Path(__file__).with_name("rtk-metrics.py")
    other = Artifacts(root / "unobserved-cli-store").directory
    aggregate_args = [sys.executable, metrics, "--adapter-recovery-store", str(store.directory)]
    aggregate = subprocess.run(
        [*aggregate_args, "--adapter-recovery-store", str(other)], capture_output=True, timeout=5
    )
    duplicate = subprocess.run(
        [*aggregate_args, "--adapter-recovery-store", str(store.directory)], capture_output=True, timeout=5
    )
    journal.chmod(0o644)
    public_stats = stats(store.directory)
    journal.chmod(0o600)
    capped = b"0\n" * (MAX_RECOVERY_JOURNAL_BYTES // 2)
    journal.write_bytes(capped)
    os.utime(store.directory / reference, None)
    capped_recovery = recover(store.directory)
    capped_unchanged = journal.read_bytes() == capped
    prune = subprocess.run([sys.executable, script, "--prune-root", str(missing)], capture_output=True, timeout=5)
    return {
        "case": "recovery-cli",
        "passed": absent.returncode == 1
        and not absent.stdout
        and untouched
        and unknown.returncode == 0
        and _report_value(unknown.stdout) is None
        and all(result.returncode == 0 and result.stdout == raw and not result.stderr for result in (intact, repeated))
        and subset.returncode == 0
        and subset.stdout == selected
        and not subset.stderr
        and empty.returncode == 0
        and not empty.stdout
        and not empty.stderr
        and invalid.returncode == 2
        and not invalid.stdout
        and observed.returncode == 0
        and _matches_report(_report_value(observed.stdout), totals)
        and aggregate.returncode == 0
        and _matches_report(
            _report_value(aggregate.stdout),
            {
                "schema_version": 1,
                "source": "observed-adapter-recovery",
                "stores_observed": 1,
                "stores_unknown": 1,
                "retrieval_totals": totals,
            },
        )
        and duplicate.returncode == 1
        and not duplicate.stdout
        and private_journal
        and public_stats.returncode == 1
        and not public_stats.stdout
        and capped_recovery.returncode == 0
        and capped_recovery.stdout == raw
        and capped_unchanged
        and expired.returncode == 1
        and not expired.stdout
        and b"expired" in expired.stderr
        and prune.returncode == 0
        and not missing.exists(),
    }


def probe_presentation(binary, root):
    raw = vitest_fixture()
    store = Artifacts(root / "artifacts")
    options = {"exit_code": 0, "truncated": False, "binary": binary, "retain": store.retain}
    output, status = present("pnpm exec vitest run", raw, **options)
    reference = output.split(b"Raw output artifact: ")[-1].strip().decode()
    return {
        "case": "post-execution-presentation",
        "classification": status,
        "raw_bytes": len(raw),
        "presented_bytes": len(output),
        "passed": status == "filtered"
        and store.recover(reference) == raw
        and (store.directory / reference).stat().st_mode & 0o777 == 0o600
        and b"PASS (100)" in output
        and len(output) < len(raw)
        and present("pnpm exec vitest run --reporter=json", raw, **options) == (raw, "exact")
        and present("pnpm exec vitest run", raw, **dict(options, exit_code=1)) == (raw, "raw")
        and present("pnpm exec vitest run", raw, **dict(options, truncated=True)) == (raw, "raw")
        and present("pnpm exec vitest run", raw, **dict(options, binary=root / "missing")) == (raw, "degraded"),
    }


def probe_filter_stderr(binary, root):
    raw = vitest_fixture()
    store = Artifacts(root / "notice-artifacts")
    shim = root / "rtk-notice"
    notice = "[rtk] /!\\ No hook installed — run `rtk init -g` for automatic token savings"

    def run(extra):
        lines = ["#!/bin/sh", f"printf '%s\\n' {shlex.quote(notice)} >&2"]
        if extra:
            lines.append("printf '%s\\n' 'unexpected warning' >&2")
        lines.append(f'exec {shlex.quote(str(binary))} "$@"')
        shim.write_text("\n".join(lines) + "\n")
        shim.chmod(0o700)
        return present("pnpm exec vitest run", raw, exit_code=0, truncated=False, binary=shim, retain=store.retain)

    output, status = run(False)
    warning = run(True)
    return {
        "case": "filter-stderr-notice",
        "passed": status == "filtered" and len(output) < len(raw) and warning == (raw, "degraded"),
    }


def probe_claude_presentation(binary, root):
    raw = vitest_fixture()
    directory = root / "claude-artifacts"
    adapter = Path(__file__).with_name("rtk-claude.py")
    env = dict(os.environ, EMDASH_RTK_BIN=str(binary), EMDASH_RTK_STORE=str(directory))
    env.pop("RTK_DISABLED", None)
    response = {"stdout": raw.decode(), "stderr": "", "interrupted": False, "isImage": False, "noOutputExpected": False}

    def invoke(command, tool_response, event="PostToolUse"):
        payload = json.dumps(
            {
                "hook_event_name": event,
                "tool_name": "Bash",
                "tool_input": {"command": command},
                "tool_response": tool_response,
            }
        ).encode()
        return subprocess.check_output([sys.executable, adapter], input=payload, env=env, timeout=8)

    command = "pnpm exec vitest run"
    output = invoke(command, response)
    gateway = root / "gateway" / adapter.name
    gateway.parent.mkdir()
    for name in (adapter.name, "rtk_artifacts.py", "rtk_output.py"):
        shutil.copyfile(adapter.with_name(name), gateway.with_name(name))
    ownership = dict(
        env,
        EMDASH_RTK_CLAUDE_RECEIPTS="1",
        EMDASH_RTK_CLAUDE_HOOK=str(gateway),
        EMDASH_RTK_CLAUDE_BIN=str(binary),
        EMDASH_RTK_CLAUDE_RECOVERY=str(root / "gateway-recovery"),
    )
    ownership.pop("EMDASH_RTK_STORE", None)
    payload = json.dumps(
        {
            "hook_event_name": "PostToolUse",
            "tool_name": "Bash",
            "session_id": "00000000-0000-4000-8000-000000000001",
            "tool_input": {"command": command},
            "tool_response": response,
        }
    ).encode()
    profile = [
        sys.executable,
        adapter,
        "--rtk",
        binary,
        "--store-root",
        root / "profile-recovery",
        "--yield-to-gateway",
    ]
    profile_yielded = not subprocess.check_output(profile, input=payload, env=ownership, timeout=8)
    profile_kept = subprocess.check_output(
        profile,
        input=payload,
        env=dict(ownership, EMDASH_RTK_CLAUDE_RECOVERY=""),
        timeout=8,
    )
    gateway_result = subprocess.check_output(
        [sys.executable, gateway, "--rtk", binary, "--store-root", root / "gateway-recovery"],
        input=payload,
        env=ownership,
        timeout=8,
    )
    hook = _report_object(output).get("hookSpecificOutput")
    updated = hook.get("updatedToolOutput") if isinstance(hook, dict) else None
    shown = updated.get("stdout") if isinstance(updated, dict) else None
    if not isinstance(shown, str):
        return {"case": "claude-post-execution-presentation", "passed": False}
    reference = shown.split("Raw output artifact: ")[-1].strip()
    return {
        "case": "claude-post-execution-presentation",
        "passed": hook.get("hookEventName") == "PostToolUse"
        and profile_yielded
        and bool(profile_kept)
        and bool(gateway_result)
        and shown.startswith("PASS (100)")
        and f"Recovery store: {json.dumps(str(directory))}" in shown
        and Artifacts(directory).recover(reference) == raw
        and _matches_report(updated, {**response, "stdout": shown})
        and not invoke(command, dict(response, stderr="critical diagnostic"))
        and not invoke(command, dict(response, interrupted=True))
        and not invoke(command, response, event="PostToolUseFailure")
        and not invoke(command + " --reporter=json", response),
    }


def probe_exact_output(binary):
    retained = []

    def retain(raw):
        retained.append(raw)
        return "fixture_123456"

    cases = (
        ("git status --porcelain=v1 -z", b"?? note.txt\0", "exact"),
        ("git diff --binary", b"diff --git a/file b/file\n", "exact"),
        ("git show 'HEAD^{tree}'", b"tree HEAD^{tree}\n\nfixture\n", "exact"),
        ("tofu plan -no-color -detailed-exitcode", b"Plan: 16 to add.\n", "exact"),
        ("tofu plan -json", b'{"type":"planned_change"}\n', "exact"),
        ("terraform show -json fixture.plan", b'{"resource_changes":[]}\n', "exact"),
        ("pnpm exec vitest run --reporter=json", b'{"passed":1}\n', "exact"),
        ("git status | wc -l", b"1\n", "exact"),
        ("git status > status.txt", b"status\n", "exact"),
        ("git status && printf done", b"done\n", "unqualified"),
        ("git status", b'{"status":"fixture"}\n', "exact"),
        ("pnpm exec vitest run", b"\x1b[33mWarning:\x1b[0m deprecated setting\n", "raw"),
        ("tsc --noEmit", b"npm WARN inherited setting\n", "raw"),
        ("git status", b"invalid utf-8: \xff", "degraded"),
    )
    results = []
    for command, raw, expected in cases:
        actual, state = present(command, raw, exit_code=0, truncated=False, binary=binary, retain=retain)
        results.append({"command": command, "classification": state, "passed": actual == raw and state == expected})
    return {
        "case": "exact-output-corpus",
        "scenarios": results,
        "passed": not retained and all(result["passed"] for result in results),
    }


def probe_custom_filter(binary, root):
    project = root / "custom-filter"
    config = project / ".rtk" / "filters.toml"
    config.parent.mkdir(parents=True)
    config.write_text(r"""schema_version = 1
[filters.emdash-fixture]
match_command = "^emdash-fixture(?: fail)?$"
strip_lines_matching = ["^progress:"]

[[tests.emdash-fixture]]
name = "keeps warnings and unfamiliar lines"
input = "progress: 1\nwarning: review\nunknown format"
expected = "warning: review\nunknown format"
""")
    executable = project / "emdash-fixture"
    executable.write_text("""#!/bin/sh
i=0
while [ "$i" -lt 100 ]; do
  printf 'progress: fixture %s\\n' "$i"
  i=$((i + 1))
done
printf 'warning: review\\nunknown format\\n'
if [ "${1:-}" = fail ]; then
  printf 'diagnostic: fixture failure\\n' >&2
  exit 7
fi
""")
    executable.chmod(0o700)
    env = {
        "HOME": str(project),
        "XDG_CONFIG_HOME": str(project / "config"),
        "XDG_DATA_HOME": str(project / "data"),
        "RTK_DB_PATH": str(project / "tracking.db"),
        "PATH": str(project) + os.pathsep + os.defpath,
    }

    def run(*args):
        return subprocess.run([binary, *args], cwd=project, env=env, capture_output=True, timeout=10)

    before = run("emdash-fixture")
    trust = run("trust", "--yes")
    inline = run("verify", "--filter", "emdash-fixture", "--require-all")
    after = run("emdash-fixture")
    failure = run("emdash-fixture", "fail")
    with config.open("a") as file:
        file.write("\n# change the digest\n")
    edited = run("emdash-fixture")
    return {
        "case": "custom-filter-trust",
        "untrusted_stdout_bytes": len(before.stdout),
        "trusted_stdout_bytes": len(after.stdout),
        "edited_stdout_bytes": len(edited.stdout),
        "passed": before.returncode == 0
        and trust.returncode == 0
        and inline.returncode == 0
        and b"1/1 tests passed" in inline.stdout
        and after.returncode == 0
        and b"progress:" not in after.stdout
        and b"warning: review\nunknown format" in after.stdout
        and failure.returncode == 7
        and b"fixture failure" in failure.stderr
        and edited.returncode == 0
        and edited.stdout == before.stdout,
    }


def probe_git_conflict(binary, root):
    workspace = root / "git-conflict"
    workspace.mkdir()
    env = _git_fixture_env(root)

    def git(*args, check=True):
        return subprocess.run(
            ["git", *args],
            cwd=workspace,
            env=env,
            capture_output=True,
            check=check,
            timeout=10,
        )

    git("init", "-b", "main")
    git("config", "user.email", "fixture@example.invalid")
    git("config", "user.name", "RTK contract fixture")
    source = workspace / "conflict.txt"
    source.write_text("base")
    git("add", "conflict.txt")
    git("commit", "-m", "base")
    git("switch", "-c", "other")
    source.write_text("other")
    git("commit", "-am", "other")
    git("switch", "main")
    source.write_text("main")
    git("commit", "-am", "main")
    merge = git("merge", "other", check=False)
    status = git("status")
    store = Artifacts(root / "git-conflict-artifacts")
    output, state = present(
        "git status",
        status.stdout,
        exit_code=status.returncode,
        truncated=False,
        binary=binary,
        retain=store.retain,
    )
    exact = git("status", "--porcelain=v1", "-z")
    exact_output = present(
        "git status --porcelain=v1 -z",
        exact.stdout,
        exit_code=exact.returncode,
        truncated=False,
        binary=binary,
        retain=store.retain,
    )
    return {
        "case": "real-git-conflict",
        "presentation": state,
        "passed": merge.returncode == 1
        and b"CONFLICT" in merge.stdout
        and b"conflict.txt" in output
        and exact.stdout == b"UU conflict.txt\0"
        and exact_output == (exact.stdout, "exact"),
    }


def probe_interruption(binary, root):
    fixture = root / "tsc"
    retained = []
    scenarios = (
        ("signal", 'kill -TERM "$$"', signal.SIGTERM, False),
        ("timeout", "exec sleep 10", None, True),
    )
    runs = []
    for name, action, expected_signal, truncated in scenarios:
        fixture.write_text("#!/bin/sh\nprintf 'partial diagnostic\\n'\n" + action + "\n")
        fixture.chmod(0o700)
        try:
            result = subprocess.run([fixture, "--noEmit"], capture_output=True, timeout=1)
            raw, exit_code = result.stdout, result.returncode
            observed = expected_signal is not None and exit_code == -expected_signal
        except subprocess.TimeoutExpired as error:
            raw, exit_code = error.stdout, 124
            observed = truncated
        presented = present(
            "tsc --noEmit",
            raw or b"",
            exit_code=exit_code,
            truncated=truncated,
            binary=binary,
            retain=retained.append,
        )
        runs.append(
            {
                "scenario": name,
                "exit": exit_code,
                "passed": observed and raw == b"partial diagnostic\n" and presented == (raw, "raw"),
            }
        )
    return {"case": "shell-interruption", "runs": runs, "passed": not retained and all(run["passed"] for run in runs)}


def probe_missing_executable(binary, root):
    empty_path = root / "empty-path"
    empty_path.mkdir()
    command = "rg -nH -- NEEDLE fixture.txt"
    result = subprocess.run(
        ["/bin/sh", "-c", command],
        cwd=root,
        env={"PATH": str(empty_path), "LC_ALL": "C"},
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        timeout=5,
    )
    retained = []
    presented, classification = present(
        command,
        result.stdout,
        exit_code=result.returncode,
        truncated=False,
        binary=binary,
        retain=retained.append,
    )
    return {
        "case": "missing-executable",
        "exit": result.returncode,
        "diagnostic_bytes": len(result.stdout),
        "passed": result.returncode == 127
        and b"rg" in result.stdout
        and b"not found" in result.stdout
        and presented == result.stdout
        and classification == "raw"
        and not retained,
    }


def probe_typecheck(binary, root, tsc, pnpm=None):
    workspace_root = root / "typecheck"
    workspace = workspace_root / "packages" / "unicode-é"
    workspace.mkdir(parents=True)
    commands = [(workspace, [tsc, "--noEmit"], "tsc --noEmit")]
    if pnpm:
        (workspace_root / "pnpm-workspace.yaml").write_text("packages:\n  - 'packages/*'\n")
        (workspace_root / "package.json").write_text('{"name":"rtk-fixture","private":true}')
        (workspace / "package.json").write_text(
            json.dumps(
                {
                    "name": "rtk-typecheck-fixture",
                    "private": True,
                    "scripts": {"verify": "tsc --noEmit"},
                }
            )
        )
        bin_dir = workspace / "node_modules" / ".bin"
        bin_dir.mkdir(parents=True)
        (bin_dir / "tsc").symlink_to(tsc)
        for cwd, arguments in (
            (workspace, ["exec", "tsc", "--noEmit"]),
            (workspace_root, ["--filter", "rtk-typecheck-fixture", "run", "verify"]),
        ):
            commands.append((cwd, [pnpm, *arguments], shlex.join(["pnpm", *arguments])))
    (workspace / "tsconfig.json").write_text(
        json.dumps(
            {
                "compilerOptions": {"strict": True, "pretty": False},
                "files": ["fixture.ts"],
            }
        )
    )
    source = workspace / "fixture.ts"
    store = Artifacts(root / "typecheck-artifacts")
    results = []
    for succeeds, code in ((True, "export const value: string = 'ok';"), (False, "export const value: string = 42;")):
        source.write_text(code)
        for cwd, argv, command in commands:
            result = subprocess.run(
                argv,
                cwd=cwd,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                timeout=30,
            )
            presented, state = present(
                command,
                result.stdout,
                exit_code=result.returncode,
                truncated=False,
                binary=binary,
                retain=store.retain,
            )
            if succeeds:
                evidence = state in ("raw", "unqualified") and not re.search(rb"error TS\d+:", result.stdout)
            else:
                evidence = state == "raw" and bool(
                    re.search(
                        rb"(?:^|[\s/\\])fixture\.ts\(1,\d+\): error TS2322:",
                        result.stdout,
                    )
                )
            results.append(
                {
                    "command": command,
                    "exit": result.returncode,
                    "presentation": state,
                    "passed": result.returncode == (0 if succeeds else 1)
                    and presented == result.stdout
                    and not source.with_suffix(".js").exists()
                    and evidence,
                }
            )
    return {"case": "real-typescript", "runs": results, "passed": all(result["passed"] for result in results)}


def _eslint_warning(payload, fixture):
    reports = _report_value(payload)
    if not isinstance(reports, list) or len(reports) != 1:
        return False
    report = reports[0]
    if not _fixture_counts(report, warningCount=1, errorCount=0, fatalErrorCount=0):
        return False
    messages = report.get("messages")
    return (
        report.get("filePath") in (str(fixture.absolute()), str(fixture.resolve()))
        and isinstance(messages, list)
        and len(messages) == 1
        and _fixture_counts(messages[0], severity=1)
        and messages[0].get("ruleId") == "no-unused-vars"
    )


def probe_eslint(binary, root, eslint):
    workspace = root / "eslint"
    workspace.mkdir()
    (workspace / "eslint.config.mjs").write_text("export default [{ rules: { 'no-unused-vars': 'warn' } }];\n")
    (workspace / "fixture.js").write_text("const unused = 1;\n")
    retained = []
    cases = (
        ("warning", (), 0, "unqualified"),
        ("warning-budget", ("--max-warnings", "0"), 1, "raw"),
        ("json", ("--format", "json"), 0, "exact"),
    )
    results = []
    for name, arguments, expected_exit, expected_state in cases:
        result = subprocess.run([eslint, "fixture.js", *arguments], cwd=workspace, capture_output=True, timeout=15)
        presented, state = present(
            shlex.join(("eslint", "fixture.js", *arguments)),
            result.stdout,
            exit_code=result.returncode,
            truncated=False,
            binary=binary,
            retain=retained.append,
        )
        diagnostic = b"no-unused-vars" in result.stdout
        if name == "json":
            diagnostic = _eslint_warning(presented, workspace / "fixture.js")
        if name == "warning-budget":
            diagnostic = diagnostic and b"maximum" in result.stderr.lower()
        results.append(
            {
                "scenario": name,
                "exit": result.returncode,
                "presentation": state,
                "passed": result.returncode == expected_exit
                and state == expected_state
                and presented == result.stdout
                and diagnostic,
            }
        )
    return {"case": "real-eslint", "runs": results, "passed": not retained and all(row["passed"] for row in results)}


def _fixture_counts(report, **counts):
    # Python considers True == 1 and False == 0. Reporter counts must be integers.
    return isinstance(report, dict) and all(
        type(report.get(key)) is int and report[key] == value for key, value in counts.items()
    )


def _only_object(items):
    if isinstance(items, list) and len(items) == 1 and isinstance(items[0], dict):
        return items[0]
    return {}


def _fixture_assertion(message, suffix=""):
    if not isinstance(message, str):
        return False
    plain = re.sub(r"\x1b\[[0-9;]*m", "", message)
    labels = [line.strip() for line in plain.splitlines() if line.lstrip().startswith(("Expected:", "Received:"))]
    return labels == [f'Expected: "expected{suffix}"', f'Received: "actual{suffix}"']


def _playwright_fixture(report, filename):
    suite = _only_object(report.get("suites"))
    specs = suite.get("specs")
    if suite.get("file") != filename or suite.get("suites", []) != [] or not isinstance(specs, list):
        return False
    expected = {f"passing fixture {i}" for i in range(20)} | {"RTK assertion fixture"}
    for spec in specs:
        title = spec.get("title") if isinstance(spec, dict) else None
        if not isinstance(title, str) or title not in expected:
            return False
        expected.remove(title)
        failing = title == "RTK assertion fixture"
        test = _only_object(spec.get("tests"))
        result = _only_object(test.get("results"))
        if (
            spec.get("file") != filename
            or spec.get("ok") is not (not failing)
            or test.get("expectedStatus") != "passed"
            or test.get("status") != ("unexpected" if failing else "expected")
            or result.get("status") != ("failed" if failing else "passed")
        ):
            return False
        if failing:
            error = result.get("error")
            detail = _only_object(result.get("errors"))
            if not isinstance(error, dict) or not all(
                _fixture_assertion(item.get("message")) for item in (error, detail)
            ):
                return False
        elif "error" in result or result.get("errors") != []:
            return False
    return not expected


def _jest_fixture(report, expected_exit, workspace):
    suite = _only_object(report.get("testResults"))
    test = _only_object(suite.get("assertionResults"))
    name = "failure" if expected_exit else "pass"
    status = "failed" if expected_exit else "passed"
    messages = test.get("failureMessages")
    if (
        suite.get("name") != str(workspace.resolve() / f"{name}.test.js")
        or suite.get("status") != status
        or test.get("status") != status
        or test.get("fullName") != ("RTK assertion fixture" if expected_exit else "pass fixture")
    ):
        return False
    if not expected_exit:
        return messages == []
    return isinstance(messages, list) and len(messages) == 1 and _fixture_assertion(messages[0], "-fixture")


def probe_playwright(binary, root, playwright):
    workspace = root / "playwright"
    workspace.mkdir()
    modules = playwright.parent.parent
    if not (modules / "@playwright/test/package.json").is_file():
        raise ValueError("--playwright must point to an npm-installed @playwright/test executable")
    (workspace / "node_modules").symlink_to(modules, target_is_directory=True)
    fixture = workspace / "contract.spec.cjs"
    fixture.write_text(
        "const { test, expect } = require('@playwright/test');\n"
        "for (let i = 0; i < 20; i++) test('passing fixture ' + i, () => expect(i).toBe(i));\n"
    )
    node = subprocess.check_output(["node", "-p", "process.execPath"], text=True, timeout=10).strip()
    env = {
        "HOME": str(workspace),
        "RTK_DB_PATH": str(workspace / "tracking.db"),
        "XDG_CONFIG_HOME": str(workspace / "config"),
        "XDG_DATA_HOME": str(workspace / "data"),
        "XDG_CACHE_HOME": str(workspace / "cache"),
        "npm_config_offline": "true",
        "PATH": os.pathsep.join((str(playwright.parent), str(Path(node).parent), os.environ.get("PATH", os.defpath))),
    }

    def invoke(executable, reporter):
        return subprocess.run(
            [*executable, "test", fixture.name, "--workers=1", "--reporter", reporter],
            cwd=workspace,
            env=env,
            capture_output=True,
            timeout=30,
        )

    checks = []
    for expected_exit in (0, 1):
        if expected_exit:
            with fixture.open("a") as stream:
                stream.write("test('RTK assertion fixture', () => expect('actual').toBe('expected'));\n")
        raw = invoke((playwright,), "list")
        wrapped = invoke((binary, "playwright"), "list")
        output = wrapped.stdout + wrapped.stderr
        diagnostic = b"PASS (20)" in output and (
            not expected_exit or all(marker in output for marker in (b"RTK assertion fixture", b"actual", b"expected"))
        )
        checks.append(
            {
                "exit": wrapped.returncode,
                "passed": raw.returncode == wrapped.returncode == expected_exit
                and diagnostic
                and len(output) < len(raw.stdout + raw.stderr),
            }
        )
    structured = invoke((playwright,), "json")
    retained = []
    presented, classification = present(
        f"playwright test {fixture.name} --workers=1 --reporter json",
        structured.stdout,
        exit_code=structured.returncode,
        truncated=False,
        binary=binary,
        retain=retained.append,
    )
    report = _report_object(presented)
    exact = (
        structured.returncode == 1
        and classification == "exact"
        and presented == structured.stdout
        and not retained
        and report.get("errors") == []
        and _playwright_fixture(report, fixture.name)
        and _fixture_counts(report.get("stats"), expected=20, unexpected=1, skipped=0, flaky=0)
    )
    return {
        "case": "real-playwright",
        "runs": checks,
        "exact_json": exact,
        "passed": exact and all(row["passed"] for row in checks),
    }


def probe_jest(binary, root, jest, pnpm=None):
    workspace = root / "jest"
    workspace.mkdir()
    (workspace / "jest.config.cjs").write_text("module.exports = {testEnvironment: 'node'};\n")
    (workspace / "pass.test.js").write_text("test('pass fixture', () => expect(2 + 2).toBe(4));\n")
    (workspace / "failure.test.js").write_text(
        "test('RTK assertion fixture', () => expect('actual-fixture').toBe('expected-fixture'));\n"
    )
    env = {
        "HOME": str(workspace),
        "PATH": os.pathsep.join((str(jest.parent), os.environ.get("PATH", os.defpath))),
        "RTK_DB_PATH": str(workspace / "tracking.db"),
        "XDG_CONFIG_HOME": str(workspace / "config"),
        "XDG_DATA_HOME": str(workspace / "data"),
        "XDG_CACHE_HOME": str(workspace / "cache"),
        "CI": "1",
    }

    def invoke(arguments, environment=env):
        return subprocess.run(arguments, cwd=workspace, env=environment, capture_output=True, timeout=20)

    def matches_fixture(result, expected_exit):
        report = _report_object(result.stdout)
        return (
            report.get("success") is (expected_exit == 0)
            and report.get("wasInterrupted") is False
            and _jest_fixture(report, expected_exit, workspace)
            and _fixture_counts(
                report,
                numPassedTests=1 - expected_exit,
                numFailedTests=expected_exit,
                numTotalTests=1,
                numPendingTests=0,
                numTodoTests=0,
                numRuntimeErrorTestSuites=0,
                numPassedTestSuites=1 - expected_exit,
                numFailedTestSuites=expected_exit,
                numTotalTestSuites=1,
                numPendingTestSuites=0,
            )
        )

    runs = []
    for name, expected_exit in (("pass", 0), ("failure", 1)):
        arguments = ["--runInBand", "--runTestsByPath", f"{name}.test.js"]
        raw = invoke([jest, *arguments])
        wrapped = invoke([binary, "jest", *arguments])
        native_json = invoke([jest, *arguments, "--json"])
        bypass_json = invoke([binary, "bypass", "jest", *arguments, "--json"])
        wrapped_output = wrapped.stdout + wrapped.stderr
        json_parity = all(matches_fixture(result, expected_exit) for result in (native_json, bypass_json))
        diagnostic_preserved = name == "pass" or all(
            marker in wrapped_output for marker in (b"RTK assertion fixture", b"actual-fixture", b"expected-fixture")
        )
        runs.append(
            {
                "scenario": name,
                "exit": wrapped.returncode,
                "raw_bytes": len(raw.stdout) + len(raw.stderr),
                "wrapped_bytes": len(wrapped_output),
                "diagnostic_preserved": diagnostic_preserved,
                "json_bypass_parity": json_parity,
                "passed": raw.returncode
                == wrapped.returncode
                == native_json.returncode
                == bypass_json.returncode
                == expected_exit
                and diagnostic_preserved
                and json_parity,
            }
        )
    if pnpm:
        node = shutil.which("node")
        if not node:
            raise ValueError("requested Jest package-manager fixture requires Node")
        workspace_bin = workspace / "node_modules" / ".bin"
        workspace_bin.mkdir(parents=True)
        (workspace_bin / "jest").symlink_to(jest.resolve())
        (workspace / "package.json").write_text(
            json.dumps(
                {
                    "name": "rtk-jest-fixture",
                    "private": True,
                    "scripts": {"verify": "jest --runInBand --runTestsByPath"},
                }
            )
        )
        workspace_env = env | {"PATH": os.pathsep.join((str(Path(node).parent), os.defpath))}
        if shutil.which("jest", path=workspace_env["PATH"]):
            raise ValueError("Jest fixture requires an isolated parent PATH with no Jest")
        for form, prefix in (
            ("pnpm-exec", ["exec", "jest", "--runInBand", "--runTestsByPath"]),
            ("pnpm-script", ["run", "--silent", "verify"]),
        ):
            for name, expected_exit in (("pass", 0), ("failure", 1)):
                arguments = [pnpm, *prefix, f"{name}.test.js", "--json"]
                native = invoke(arguments, workspace_env)
                bypass = invoke([binary, "bypass", *arguments], workspace_env)
                json_parity = all(matches_fixture(result, expected_exit) for result in (native, bypass))
                runs.append(
                    {
                        "scenario": f"{form}-{name}",
                        "exit": bypass.returncode,
                        "json_bypass_parity": json_parity,
                        "passed": native.returncode == bypass.returncode == expected_exit and json_parity,
                    }
                )
    return {"case": "real-jest", "runs": runs, "passed": all(run["passed"] for run in runs)}


def probe_native_recall(binary, root, expected_version):
    workspace = root / "native-recall"
    workspace.mkdir()
    fixture = workspace / "fixture.txt"
    fixture.write_text("".join(f"match fixture line {index:04d}\n" for index in range(250)))
    env = {
        "HOME": str(workspace),
        "PATH": os.defpath,
        "XDG_CONFIG_HOME": str(workspace / "config"),
        "XDG_DATA_HOME": str(workspace / "data"),
        "RTK_DB_PATH": str(workspace / "history.db"),
        "RTK_RECALL_DB": str(workspace / "recall.db"),
    }

    Path(env["RTK_DB_PATH"]).touch(mode=0o600)

    def invoke(*args):
        return subprocess.run([binary, *args], cwd=workspace, env=env, capture_output=True, timeout=10)

    setup = invoke("config", "recall", "sqlite")
    # RTK adds filename prefixes for single-file grep. Request those explicitly
    # from both commands when verifying exact recovery.
    grep_args = ("grep", "-Hn", "match", fixture.name)
    baseline = subprocess.run(grep_args, cwd=workspace, env=env, capture_output=True, timeout=10)
    filtered = invoke(*grep_args)
    match = re.search(rb"rtk recall ([a-f0-9]{16})", filtered.stdout + filtered.stderr)
    fixture.unlink()
    recalled = invoke("recall", match[1].decode(), "--full") if match else None
    missing = invoke("recall", "ffffffffffffffff")
    metrics = Path(__file__).with_name("rtk-metrics.py")
    exported = subprocess.run(
        [
            sys.executable,
            metrics,
            "--rtk",
            binary,
            "--database",
            env["RTK_DB_PATH"],
            "--run",
            "fixture",
            "--profile",
            "local",
            "--harness",
            "shell",
            "--model-route",
            "none",
            "--project",
            "fixture",
            "--native-recall-accounting",
        ],
        env=env,
        capture_output=True,
        timeout=15,
    )
    accounting = "missing"
    export_state = "ok"
    if exported.returncode != 0:
        policy = metrics.parent.parent / "policies/operational-prompt-hydration.md"
        export_state = "helper-failed" if policy.is_file() else "policy-missing"
    else:
        report = _report_value(exported.stdout)
        if isinstance(report, dict):
            accounting = report.get("native_recall_accounting", "missing")
        else:
            export_state = "invalid-json"
    expected_accounting = None
    if recalled is not None and tuple(map(int, expected_version.split("."))) >= (1, 3, 0):
        expected_accounting = {
            "recall_events": 1,
            "unattributed_recall_events": 1,
            "retrieved_output_tokens": (len(recalled.stdout) + 3) // 4,
            "measurement_complete": False,
        }
    verified = export_state == "ok" and _matches_report(accounting, expected_accounting)
    return {
        "case": "native-recall",
        "aggregate_export_state": export_state,
        "aggregate_export_exit": exported.returncode,
        "aggregate_export_verified": verified,
        "presented_bytes": len(filtered.stdout),
        "recalled_bytes": len(recalled.stdout) if recalled else None,
        "passed": setup.returncode == baseline.returncode == filtered.returncode == 0
        and not baseline.stderr
        and recalled is not None
        and recalled.returncode == 0
        and recalled.stdout == baseline.stdout
        and b"match fixture line 0249" not in filtered.stdout
        and missing.returncode != 0
        and not missing.stdout
        and verified
        and not exported.stderr
        and b"match fixture line" not in exported.stdout
        and str(workspace).encode() not in exported.stdout
        and match[1] not in exported.stdout,
    }


def probe_antigravity_init(binary, root):
    workspace = root / "antigravity-init"
    workspace.mkdir()
    env = {
        "HOME": str(workspace),
        "PATH": os.defpath,
        "XDG_CONFIG_HOME": str(workspace / "config"),
        "XDG_DATA_HOME": str(workspace / "data"),
    }
    result = subprocess.run(
        [binary, "init", "--global", "--agent", "antigravity", "--no-patch"],
        cwd=workspace,
        env=env,
        capture_output=True,
        timeout=10,
    )
    hooks_path = workspace / ".gemini/config/plugins/rtk/hooks.json"
    hooks = _report_object(hooks_path.read_bytes()) if hooks_path.is_file() else {}
    expected = {
        "rtk-rewrite": {
            "enabled": True,
            "PreToolUse": [
                {
                    "matcher": "run_command",
                    "hooks": [{"type": "command", "command": "rtk hook antigravity", "timeout": 10}],
                }
            ],
        },
    }
    return {
        "case": "antigravity-init",
        "installer_exit": result.returncode,
        "pre_execution_rewrite_only": _matches_report(hooks, expected),
        "passed": result.returncode == 0 and _matches_report(hooks, expected),
    }


def probe_codex_init(binary, root):
    workspace = root / "codex-init"
    workspace.mkdir()
    profile = workspace / "profile"
    profile.mkdir(mode=0o700)
    config = profile / "config.toml"
    instructions = profile / "AGENTS.md"
    hooks = profile / "hooks.json"
    config_bytes = b'model = "fixture-model"\n'
    instruction = "Keep this existing fixture instruction."
    unrelated_hook = {"matcher": "Read", "hooks": [{"type": "command", "command": "echo keep-fixture"}]}
    fixtures = {
        config: config_bytes,
        instructions: (instruction + "\n").encode(),
        hooks: json.dumps({"hooks": {"PostToolUse": [unrelated_hook]}}).encode(),
    }
    for path, content in fixtures.items():
        path.write_bytes(content)
        path.chmod(0o600)

    env = {
        "HOME": str(workspace),
        "PATH": os.defpath,
        "CODEX_HOME": str(profile),
        "XDG_CONFIG_HOME": str(workspace / "config"),
        "XDG_DATA_HOME": str(workspace / "data"),
    }
    attempts = []
    for _ in range(2):
        result = subprocess.run(
            [binary, "init", "--global", "--codex"],
            cwd=workspace,
            env=env,
            input=b"",
            capture_output=True,
            timeout=10,
            umask=0o022,
        )
        registry = _report_object(hooks.read_bytes()).get("hooks") if hooks.is_file() else None
        registry = registry if isinstance(registry, dict) else {}
        entries = registry.get("PreToolUse")
        bash_hooks = (
            [entry for entry in entries if isinstance(entry, dict) and entry.get("matcher") == "Bash"]
            if isinstance(entries, list)
            else []
        )
        commands = bash_hooks[0].get("hooks") if len(bash_hooks) == 1 else None
        registered = (
            isinstance(commands, list)
            and len(commands) == 1
            and isinstance(commands[0], dict)
            and commands[0].get("type") == "command"
            and commands[0].get("command") == "rtk hook codex"
        )
        attempts.append(
            {
                "exit": result.returncode,
                "private_modes_preserved": all(
                    path.is_file() and path.stat().st_mode & 0o7777 == 0o600 for path in fixtures
                ),
                "config_preserved": config.is_file() and config.read_bytes() == config_bytes,
                "instructions_preserved": instructions.is_file() and instruction in instructions.read_text(),
                "unrelated_hook_preserved": registry.get("PostToolUse") == [unrelated_hook],
                "bash_registration": registered,
                "rtk_instructions_present": (profile / "RTK.md").is_file(),
            }
        )
    return {
        "case": "codex-init-private-files",
        "attempts": attempts,
        "passed": all(
            attempt["exit"] == 0 and all(value for key, value in attempt.items() if key != "exit")
            for attempt in attempts
        ),
    }


def probe_ripgrep(binary, root, rg):
    workspace = root / "ripgrep"
    workspace.mkdir()
    fixture = workspace / "é fixture.txt"
    fixture.write_text(
        "".join(f"match fixture line {index:04d}\n" for index in range(249)) + "match final value 8f2a781a\n"
    )
    env = dict(os.environ)
    env.pop("RIPGREP_CONFIG_PATH", None)
    store = Artifacts(root / "ripgrep-artifacts")

    def run(pattern, *paths):
        result = subprocess.run(
            [rg, "-nH", "--", pattern, *paths], cwd=workspace, env=env, capture_output=True, timeout=10
        )
        command = shlex.join(["rg", "-nH", "--", pattern, *paths])
        shown, state = present(
            command, result.stdout, exit_code=result.returncode, truncated=False, binary=binary, retain=store.retain
        )
        return result, shown, state

    matches, shown, state = run("match", fixture.name)
    no_match, missing, no_match_state = run("absent", fixture.name)
    second = workspace / "second.txt"
    second.write_text("match second path final 7a4b91c2\n")
    multi, multi_shown, multi_state = run("match", fixture.name, second.name)
    reference = shown.split(b"Raw output artifact: ")[-1].strip().decode()
    multi_reference = multi_shown.split(b"Raw output artifact: ")[-1].strip().decode()
    native_env = {
        "HOME": str(workspace),
        "PATH": str(rg.parent) + os.pathsep + os.defpath,
        "XDG_CONFIG_HOME": str(workspace / "native-config"),
        "XDG_DATA_HOME": str(workspace / "native-data"),
        "RTK_DB_PATH": str(workspace / "native-history.db"),
        "RTK_RECALL_DB": str(workspace / "native-recall.db"),
    }

    def invoke(*args):
        return subprocess.run(args, cwd=workspace, env=native_env, capture_output=True, timeout=10)

    # This single-file ASCII fixture permits only the documented native differences.
    # Keep the bypass comparison independent and strictly byte-for-byte.
    def numbered(lines, prefix, shorten=False):
        return "".join(
            f"{prefix}{number}:{line[:80] + '...' if shorten else line}\n" for number, line in enumerate(lines, 1)
        ).encode()

    configured = invoke(binary, "config", "recall", "sqlite")
    exact_paths = []
    marker = "middle marker 8f2a781a"
    for width, flag in ((80, "-n"), (80, "-nH"), (81, "-nH")):
        wide = workspace / f"width-{width}{flag}.txt"
        lines = ["match ".ljust(width, "x") for _ in range(240)]
        lines[120] = lines[120][: -len(marker)] + marker
        wide.write_text("\n".join(lines) + "\n")
        args = (flag, "match", wide.name)
        raw = invoke(rg, *args)
        preview = invoke(binary, "rg", *args)
        hint = re.search(rb"rtk recall ([a-f0-9]{16})", preview.stdout)
        replay = invoke(binary, "recall", hint[1].decode(), "--full") if hint else None
        bypass = invoke(binary, "bypass", "rg", *args)
        filename = wide.name + ":"
        expected = numbered(lines, filename if flag == "-nH" else "")
        permitted = {expected}
        if flag == "-n":
            permitted.add(numbered(lines, filename))
        if width == 81:
            permitted.add(numbered(lines, filename, shorten=True))
        exact_paths.append(
            {
                "source_width": width,
                "search_flag": flag,
                "raw_includes_filename": raw.stdout.startswith(wide.name.encode() + b":"),
                "native_recall_includes_filename": replay is not None
                and replay.stdout.startswith(wide.name.encode() + b":"),
                "native_recall_content_valid": raw.stdout == expected
                and replay is not None
                and replay.stdout in permitted,
                "native_recall_equals_raw": replay is not None and replay.stdout == raw.stdout,
                "native_recall_has_middle_marker": replay is not None and marker.encode() in replay.stdout,
                "exact_bypass": raw.returncode == bypass.returncode == 0
                and raw.stdout == bypass.stdout
                and raw.stderr == bypass.stderr
                and marker.encode() in bypass.stdout,
                "recall_observed": preview.returncode == 0 and replay is not None and replay.returncode == 0,
            }
        )
    return {
        "case": "real-ripgrep-presentation",
        "raw_bytes": len(matches.stdout),
        "presented_bytes": len(shown),
        "native_exact_paths": exact_paths,
        "passed": configured.returncode == 0
        and all(
            row["exact_bypass"] and row["recall_observed"] and row["native_recall_content_valid"] for row in exact_paths
        )
        and matches.returncode == 0
        and not matches.stderr
        and state == "filtered"
        and len(shown) < len(matches.stdout)
        and "é fixture.txt".encode() in shown
        and b"match final value 8f2a781a" in shown
        and store.recover(reference) == matches.stdout
        and multi.returncode == 0
        and not multi.stderr
        and multi_state == "filtered"
        and b"second.txt:1:match second path final 7a4b91c2" in multi.stdout
        and multi.stdout.rstrip(b"\n").rsplit(b"\n", 1)[-1] in multi_shown
        and store.recover(multi_reference) == multi.stdout
        and no_match.returncode == 1
        and no_match_state == "raw"
        and missing == no_match.stdout,
    }


def probe_mise(binary, root, mise):
    workspace = (root / "mise-workspace").resolve()
    workspace.mkdir()
    (workspace / "mise.toml").write_text(
        '[tasks.fixture-ok]\nrun = "pwd"\n[tasks.fixture-fail]\nrun = "echo \'fixture diagnostic\' >&2; exit 7"\n'
    )
    env = dict(os.environ, MISE_TRUSTED_CONFIG_PATHS=str(workspace), RTK_DB_PATH=str(root / "mise.db"))
    env["PATH"] = str(mise.parent) + os.pathsep + env.get("PATH", os.defpath)
    cases = []
    for target, expected, marker in (
        ("fixture-ok", 0, str(workspace).encode()),
        ("fixture-fail", 7, b"fixture diagnostic"),
    ):
        raw, filtered = [
            subprocess.run([*prefix, command, "run", target], cwd=workspace, env=env, capture_output=True, timeout=15)
            for prefix, command in (([], mise), ([binary], "mise"))
        ]
        cases.append(
            {
                "target": target,
                "raw_exit": raw.returncode,
                "filtered_exit": filtered.returncode,
                "passed": raw.returncode == filtered.returncode == expected
                and all(marker in result.stdout + result.stderr for result in (raw, filtered)),
            }
        )
    return {"case": "real-mise-task", "runs": cases, "passed": all(case["passed"] for case in cases)}


def probe_git_branch_inventory(binary, root, expected_version):
    repository = root / "branch-inventory"
    repository.mkdir()
    env = {
        "HOME": str(repository),
        "XDG_CONFIG_HOME": str(repository / "config"),
        "XDG_DATA_HOME": str(repository / "data"),
        "RTK_DB_PATH": str(repository / "tracking.db"),
        "GIT_CONFIG_NOSYSTEM": "1",
        "PATH": os.defpath,
        "LC_ALL": "C",
    }
    for args in (
        ("init", "-qb", "local-main"),
        (
            "-c",
            "user.name=Fixture",
            "-c",
            "user.email=fixture@example.invalid",
            "commit",
            "-qm",
            "seed",
            "--allow-empty",
        ),
        ("branch", "local-side"),
        ("update-ref", "refs/remotes/origin/remote-only", "HEAD"),
        ("symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/remote-only"),
    ):
        subprocess.run(["git", *args], cwd=repository, env=env, check=True, capture_output=True, timeout=10)
    checks = []
    for flags, raw_remote, raw_alias in (([], False, False), (["--all"], True, True), (["--remotes"], True, True)):
        raw, filtered = [
            subprocess.run([*prefix, "git", "branch", *flags], cwd=repository, env=env, capture_output=True, timeout=10)
            for prefix in ([], [binary])
        ]
        wrapped_remote = b"remote-only" in filtered.stdout
        wrapped_alias = b"origin/HEAD" in filtered.stdout
        expected_wrapped_remote = raw_remote or expected_version == "1.2.1"
        # Both qualified releases collapse the alias in the combined display.
        expected_wrapped_alias = flags == ["--remotes"]
        checks.append(
            {
                "flags": flags,
                "raw_alias": b"origin/HEAD" in raw.stdout,
                "wrapped_alias": wrapped_alias,
                "wrapped_remote": wrapped_remote,
                "passed": raw.returncode == filtered.returncode == 0
                and (b"remote-only" in raw.stdout) == raw_remote
                and (b"origin/HEAD" in raw.stdout) == raw_alias
                and (b"local-main" in raw.stdout) == (b"local-main" in filtered.stdout) == (flags != ["--remotes"])
                and (b"local-side" in raw.stdout) == (b"local-side" in filtered.stdout) == (flags != ["--remotes"])
                and wrapped_remote == expected_wrapped_remote
                and wrapped_alias == expected_wrapped_alias,
            }
        )
    return {"case": "git-branch-inventory", "runs": checks, "passed": all(case["passed"] for case in checks)}


def probe_git_status_clean_phrase(binary, root, expected_version):
    repository = root / "status-clean-phrase"
    repository.mkdir()
    env = dict(_git_fixture_env(root), RTK_RECALL="0", RTK_TEE="0")
    subprocess.run(
        ["git", "init", "-qb", "fixture"], cwd=repository, env=env, check=True, capture_output=True, timeout=10
    )
    (repository / "nothing to commit, working tree clean").touch()
    later = b"zz-after.txt"
    (repository / later.decode()).touch()
    args = ["git", "status", "--long"]
    raw, wrapped = [
        subprocess.run(prefix + args, cwd=repository, env=env, capture_output=True, timeout=10)
        for prefix in ([], [binary])
    ]
    retained = []

    def retain(payload):
        retained.append(payload)
        return "fixture-status-clean-phrase"

    presented, classification = present(
        "git status --long",
        raw.stdout,
        exit_code=raw.returncode,
        truncated=False,
        binary=binary,
        retain=retain,
    )
    return {
        "case": "git-status-clean-phrase-filename",
        "wrapped_preserved_later_entry": later in wrapped.stdout,
        "adapter_preserved_later_entry": later in presented,
        "passed": raw.returncode == wrapped.returncode == 0
        and later in raw.stdout
        and later in presented
        and (later in wrapped.stdout) == (expected_version != "1.2.1")
        and classification in {"filtered", "unchanged"}
        and (presented == raw.stdout or retained == [raw.stdout]),
    }


def probe_pnpm_stdout_failure(binary, root, expected_version):
    fixture = root / "pnpm-stdout-failure"
    fixture.mkdir()
    pnpm = fixture / "pnpm"
    progress = b"Progress: resolved 1\n"
    diagnostic = b"ERR_PNPM_FIXTURE stdout-only reason\n"
    pnpm.write_bytes(
        b"#!/bin/sh\nprintf '%s\\n' '" + progress.rstrip(b"\n") + b"' '" + diagnostic.rstrip(b"\n") + b"'\nexit 17\n"
    )
    pnpm.chmod(0o700)
    env = {
        "HOME": str(fixture),
        "XDG_DATA_HOME": str(fixture / "data"),
        "XDG_CONFIG_HOME": str(fixture / "config"),
        "RTK_DB_PATH": str(fixture / "tracking.db"),
        "PATH": str(fixture) + os.pathsep + os.defpath,
    }
    raw, filtered = [
        subprocess.run([*command, "install"], cwd=fixture, env=env, capture_output=True, timeout=10)
        for command in ([pnpm], [binary, "pnpm"])
    ]
    restored, classification = present(
        "pnpm install",
        raw.stdout,
        exit_code=raw.returncode,
        truncated=False,
        binary=binary,
        retain=lambda _: None,
    )
    # Record the active pin's known limitation so future pins are expected to fix it.
    expected_stdout = b"" if expected_version == "1.2.1" else diagnostic
    return {
        "case": "pnpm-install-stdout-failure",
        "raw_exit": raw.returncode,
        "filtered_exit": filtered.returncode,
        "raw_stdout_bytes": len(raw.stdout),
        "filtered_stdout_bytes": len(filtered.stdout),
        "filtered_preserved_diagnostic": diagnostic in filtered.stdout,
        "adapter_classification": classification,
        "passed": raw.returncode == filtered.returncode == 17
        and raw.stdout == progress + diagnostic
        and filtered.stdout == expected_stdout
        and raw.stderr == filtered.stderr == b""
        and (restored, classification) == (raw.stdout, "raw"),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--rtk", default="rtk", help="Executable path or command name")
    releases = parser.add_mutually_exclusive_group()
    releases.add_argument("--expected-version", help="Expected version of an independently verified executable")
    releases.add_argument(
        "--candidate", action="store_true", help="Use the candidate version declared by the canonical installer"
    )
    parser.add_argument("--tsc", help="Optional TypeScript executable for a real pass/fail typecheck")
    parser.add_argument("--pnpm", help="Run workspace checks with --tsc or --jest")
    parser.add_argument("--mise", help="Optional mise executable for a real task pass/fail check")
    parser.add_argument("--jest", help="Optional Jest executable for test and JSON bypass parity")
    parser.add_argument("--playwright", help="Optional npm-installed Playwright Test executable")
    parser.add_argument("--eslint", help="Optional ESLint executable for real warning and JSON checks")
    parser.add_argument("--rg", help="Optional ripgrep executable for real shell output fixtures")
    args = parser.parse_args()
    for option, value in vars(args).items():
        if isinstance(value, str) and not value.strip():
            parser.error(f"--{option.replace('_', '-')} requires a nonempty value")
    if args.expected_version and not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", args.expected_version):
        parser.error("--expected-version requires a numeric major.minor.patch release")
    if args.pnpm and not (args.tsc or args.jest):
        parser.error("--pnpm requires --tsc or --jest")
    expected_version = args.expected_version
    if expected_version is None:
        pin = runpy.run_path(str(Path(__file__).resolve().parents[1] / "bootstrap/install-rtk.py"))
        expected_version = pin["CANDIDATE"][0] if args.candidate else pin["VERSION"]
    binary = shutil.which(args.rtk)
    if not binary:
        parser.exit(1, "RTK executable unavailable\n")
    try:
        with tempfile.TemporaryDirectory(prefix="emdash-rtk-contract-") as directory:
            root = Path(directory)
            binary = Path(binary).absolute()
            checks = probe(binary, root, expected_version)
            checks.append(probe_accounting(binary, root))
            checks.append(probe_parallel_recovery(binary, root))
            checks.append(probe_adapter_recovery_ownership(binary, root))
            checks.append(probe_presentation(binary, root))
            checks.append(probe_recovery_retention_limit(binary, root))
            checks.append(probe_recovery_pruning(root))
            checks.append(probe_recovery_cli(root))
            checks.append(probe_filter_stderr(binary, root))
            checks.append(probe_claude_presentation(binary, root))
            checks.append(probe_exact_output(binary))
            checks.append(probe_custom_filter(binary, root))
            checks.append(probe_native_recall(binary, root, expected_version))
            checks.append(probe_codex_init(binary, root))
            checks.append(probe_antigravity_init(binary, root))
            checks.append(probe_git_conflict(binary, root))
            checks.append(probe_git_branch_inventory(binary, root, expected_version))
            checks.append(probe_git_status_clean_phrase(binary, root, expected_version))
            checks.append(probe_interruption(binary, root))
            checks.append(probe_missing_executable(binary, root))
            checks.append(probe_pnpm_stdout_failure(binary, root, expected_version))
            pnpm = shutil.which(args.pnpm) if args.pnpm else None
            if args.pnpm and not pnpm:
                raise ValueError("requested pnpm executable unavailable")
            if pnpm:
                pnpm = str(Path(pnpm).absolute())
            if args.tsc:
                tsc = shutil.which(args.tsc)
                if not tsc:
                    raise ValueError("requested TypeScript executable unavailable")
                checks.append(probe_typecheck(binary, root, Path(tsc).absolute(), pnpm))
            if args.mise:
                mise = shutil.which(args.mise)
                if not mise:
                    raise ValueError("requested mise executable unavailable")
                checks.append(probe_mise(binary, root, Path(mise).absolute()))
            if args.playwright:
                playwright = shutil.which(args.playwright)
                if not playwright:
                    raise ValueError("requested Playwright Test executable unavailable")
                checks.append(probe_playwright(binary, root, Path(playwright).absolute()))
            if args.eslint:
                eslint = shutil.which(args.eslint)
                if not eslint:
                    raise ValueError("requested ESLint executable unavailable")
                checks.append(probe_eslint(binary, root, Path(eslint).absolute()))
            if args.jest:
                jest = shutil.which(args.jest)
                if not jest:
                    raise ValueError("requested Jest executable unavailable")
                checks.append(probe_jest(binary, root, Path(jest).absolute(), pnpm))
            if args.rg:
                rg = shutil.which(args.rg)
                if not rg:
                    raise ValueError("requested ripgrep executable unavailable")
                checks.append(probe_ripgrep(binary, root, Path(rg).absolute()))
    except (OSError, subprocess.SubprocessError, ValueError) as error:
        parser.exit(1, f"RTK contract probe failed: {error}\n")
    passed = all(check["passed"] for check in checks)
    print(json.dumps({"scope": "isolated-cli", "passed": passed, "checks": checks}, indent=2))
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
