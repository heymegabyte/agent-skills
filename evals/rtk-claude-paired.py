"""Run the opt-in paired RTK marker workload and emit a sanitized receipt."""

import json
import os
import re
import runpy
import secrets
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONTROL = HERE.parent / "control-plane"
parse_turn = runpy.run_path(str(HERE / "rtk-claude-receipt.py"))["parse_turn"]
COMMAND = "rg -nH -- RTK_EVAL_ROW index.txt"
CASE = "claude-rtk-marker"


def run_turn(workspace, store, marker, baseline, filtered, rtk_path, *, sessions=None):
    path = os.pathsep.join((str(rtk_path.parent), os.environ.get("PATH", os.defpath)))
    env = dict(os.environ, EMDASH_RTK_LIVE_EVAL="1", EMDASH_RTK_STORE=str(store), PATH=path)
    env.pop("RIPGREP_CONFIG_PATH", None)
    if filtered:
        env.pop("RTK_DISABLED", None)
    else:
        env["RTK_DISABLED"] = "1"
    prompt = (
        f"Run exactly one Bash command: {COMMAND}. Reply only with the value after marker= on the first matching line."
    )
    invocation = [
        sys.executable,
        str(CONTROL / "rtk-claude-launch.py"),
        "-p",
        "--verbose",
        "--output-format",
        "stream-json",
        "--model",
        "sonnet",
        "--strict-mcp-config",
        "--mcp-config",
        '{"mcpServers":{}}',
        "--tools",
        "Bash",
        "--allowedTools",
        f"Bash({COMMAND})",
        "--no-session-persistence",
        "--",
        prompt,
    ]
    started = time.monotonic()
    result = subprocess.run(invocation, cwd=workspace, env=env, capture_output=True, timeout=75)
    receipt, output = parse_turn(
        result.stdout,
        COMMAND,
        marker,
        result.returncode,
        round(time.monotonic() - started, 3),
        sessions=sessions,
    )
    reference = re.search(rb"(?m)^Raw output artifact: ([0-9a-f]{32})$", output or b"")
    originals = (baseline, baseline.removesuffix(b"\n"))
    if filtered and reference and output.count(b"Raw output artifact:") == 1:
        recovered = subprocess.run(
            [sys.executable, str(CONTROL / "rtk-recover.py"), "--store", str(store), reference[1].decode("ascii")],
            capture_output=True,
            timeout=10,
        )
        parity = recovered.returncode == 0 and recovered.stdout in originals
        parity = parity and len(output) < len(baseline)
    elif filtered:
        parity = False
    else:
        parity = output in originals and reference is None
    receipt.update(
        mode="filtered" if filtered else "raw",
        exact_output_parity=parity,
        launcher_retries=0,
    )
    return receipt


def verify_rtk():
    doctor = [sys.executable, str(CONTROL / "rtk-doctor.py"), "--cache"]
    if os.environ.get("EMDASH_RTK_EVAL_CANDIDATE") == "1":
        doctor.append("--candidate")
    receipt = json.loads(
        subprocess.check_output(
            doctor,
            stderr=subprocess.PIPE,
            timeout=15,
        )
    )
    binary = receipt["binary"]
    if binary["state"] != "installed" or binary["edition"] != "rtk-oss":
        raise ValueError("RTK evaluation requires the archive-verified OSS release")
    return Path(binary["path"]), {
        "version": binary["version"],
        "edition": binary["edition"],
        "archive_sha256": binary["archive_sha256"],
        "policy_sha256": receipt["policy_sha256"],
    }


def evaluate():
    rtk_path, binary = verify_rtk()
    marker = secrets.token_hex(8)
    with tempfile.TemporaryDirectory(prefix="rtk-claude-eval-") as root:
        workspace = Path(root) / "workspace"
        workspace.mkdir()
        rows = [f"RTK_EVAL_ROW {'x' * 65} marker={marker if i == 0 else f'row-{i:04}'}\n" for i in range(250)]
        fixture = "".join(rows).encode("utf-8")
        expected = "".join(f"index.txt:{number}:{row}" for number, row in enumerate(rows, 1)).encode("utf-8")
        (workspace / "index.txt").write_bytes(fixture)
        env = os.environ.copy()
        env.pop("RIPGREP_CONFIG_PATH", None)
        baseline = subprocess.check_output(COMMAND.split(), cwd=workspace, env=env, stderr=subprocess.PIPE, timeout=10)
        if baseline != expected or (workspace / "index.txt").read_bytes() != fixture:
            raise ValueError("Unexpected marker baseline")
        sessions = set()
        turns = []
        for index, filtered in enumerate((True, False, False, True)):
            store = Path(root) / f"store-{index}"
            store.mkdir(mode=0o700)
            turns.append(run_turn(workspace, store, marker, baseline, filtered, rtk_path, sessions=sessions))
            if (workspace / "index.txt").read_bytes() != fixture:
                raise ValueError("Marker fixture changed")
    same_model = len({turn["model"] for turn in turns}) == 1
    return {
        "case": CASE,
        "rtk": binary,
        "baseline_bytes": len(baseline),
        "turns": turns,
        "passed": same_model and all(turn["task_passed"] and turn["exact_output_parity"] for turn in turns),
    }


if __name__ == "__main__":
    if len(sys.argv) not in (2, 4) or sys.argv[1:2] != [CASE] or os.environ.get("EMDASH_RTK_LIVE_EVAL") != "1":
        raise SystemExit("Select the paired case and set EMDASH_RTK_LIVE_EVAL=1.")
    provider = len(sys.argv) == 4
    try:
        receipt = evaluate()
    except (KeyError, TypeError, AttributeError, RecursionError, OSError, ValueError, subprocess.SubprocessError):
        if provider:
            # Promptfoo retries a failing provider process. A terminal receipt
            # lets its assertion fail without replaying live subscription work.
            receipt = {"case": CASE, "error": "incomplete-native-receipt", "passed": False}
        else:
            raise SystemExit("Claude paired evaluation could not collect a complete native receipt.") from None
    print(json.dumps(receipt))
    if not provider and not receipt["passed"]:
        raise SystemExit(1)
