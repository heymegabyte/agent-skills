"""Advisory local scan. No transcript input, remote rules, logs or automatic learning."""

import fcntl
import hashlib
import json
import os
import re
import signal
import subprocess
import tempfile
import time
from pathlib import Path

RULES = Path(__file__).resolve().parents[1] / "semgrep-rules/theme-tools"
SEMGREP = "/opt/homebrew/bin/semgrep"
CAP = 256 * 1024
MAX_FILES = 32


def review(cwd, state, tool=SEMGREP):
    deadline = time.monotonic() + 18
    env = {
        "PATH": "/opt/homebrew/bin:/usr/bin:/bin",
        "HOME": str(Path.home()),
        "GIT_TERMINAL_PROMPT": "0",
        "GIT_OPTIONAL_LOCKS": "0",
        "SEMGREP_SEND_METRICS": "off",
    }

    def run(args, directory, limit=CAP):
        with tempfile.TemporaryFile() as out:
            proc = subprocess.Popen(
                args,
                cwd=directory,
                stdin=subprocess.DEVNULL,
                stdout=out,
                stderr=subprocess.DEVNULL,
                env=env,
                start_new_session=True,
            )
            try:
                code = proc.wait(timeout=max(0.001, deadline - time.monotonic()))
            except subprocess.TimeoutExpired:
                try:
                    os.killpg(proc.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                proc.wait()
                raise
            if code or out.tell() > limit:
                raise ValueError("command failed or exceeded output budget")
            out.seek(0)
            return out.read()

    def git(*args):
        return run(["/usr/bin/git", "-c", "core.fsmonitor=false", *args], cwd)

    cwd = Path(os.fsdecode(git("rev-parse", "--show-toplevel").rstrip(b"\n"))).resolve()
    key = hashlib.sha256(os.fsencode(cwd)).hexdigest()
    state.mkdir(mode=0o700, exist_ok=True, parents=True)
    if state.is_symlink() or state.stat().st_uid != os.getuid() or state.stat().st_mode & 0o077:
        return
    with (state / (key + ".lock")).open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        dest = state / (key + ".json")
        previous = json.loads(dest.read_text()) if dest.exists() else {}
        record = {"status": "error", "partial": True, "files": 0, "checked": int(time.time())}
        try:
            head = (
                git("rev-parse", "--verify", "--quiet", "HEAD").strip().decode()
                if git("rev-parse", "--revs-only", "HEAD").strip()
                else ""
            )
            record["head"] = head
            opts = ["--no-ext-diff", "--no-textconv", "--name-only", "-z", "--diff-filter=ACMRT"]

            def paths(raw):
                return set(filter(None, os.fsdecode(raw).split("\0")))

            staged = paths(git("diff", "--cached", *opts))
            changed = paths(git("diff", *opts)) | paths(git("ls-files", "-oz", "--exclude-standard"))
            if head:
                recent = (
                    git("rev-list", "--first-parent", "--since=10 minutes ago", "--max-count=10", "HEAD")
                    .decode()
                    .splitlines()
                )
                prior = previous.get("head")
                if prior != head and prior in recent:
                    recent = recent[: recent.index(prior)]
                if recent:
                    for rev in recent:
                        changed |= paths(git("diff-tree", "--root", "-r", "--no-commit-id", *opts, rev))
            configs = sorted(RULES.glob("*.yaml"))
            if not configs:
                raise ValueError("missing rules")
            digest = hashlib.sha256(Path(__file__).read_bytes())
            for config in configs:
                digest.update(config.read_bytes())
            record["partial"] = False
            with tempfile.TemporaryDirectory() as temp:
                base = Path(temp)
                for layer, names in [("index", staged), ("tree", changed)]:
                    for name in sorted(names):
                        if time.monotonic() >= deadline:
                            raise subprocess.TimeoutExpired("closeout", 18)
                        src = cwd / name
                        if src.suffix not in {".ts", ".tsx", ".sh", ".bash"} and src.name != "package.json":
                            continue
                        if (
                            record["files"] >= MAX_FILES
                            or src.resolve() != src
                            or not src.is_relative_to(cwd)
                            or ".." in Path(name).parts
                        ):
                            record["partial"] = True
                            continue
                        if layer == "index":
                            data = git("cat-file", "blob", ":" + name)
                        elif src.is_file() and src.stat().st_size <= CAP:
                            with src.open("rb") as f:
                                data = f.read(CAP + 1)
                        else:
                            record["partial"] = True
                            continue
                        if len(data) > CAP:
                            record["partial"] = True
                            continue
                        folder = base / str(record["files"])
                        folder.mkdir()
                        suffix = "package.json" if src.name == "package.json" else "input" + src.suffix
                        (folder / suffix).write_bytes(data)
                        digest.update(suffix.encode() + hashlib.sha256(data).digest())
                        record["files"] += 1
                record["fingerprint"] = digest.hexdigest()
                if (
                    previous.get("fingerprint") == record["fingerprint"]
                    and previous.get("head") == head
                    and previous.get("partial") == record["partial"]
                    and previous.get("status") in {"findings", "clean", "empty"}
                ):
                    return
                if not record["files"]:
                    record["status"] = "partial" if record["partial"] else "empty"
                else:
                    args = [
                        tool,
                        "scan",
                        "--metrics=off",
                        "--disable-version-check",
                        "--json",
                        "--jobs=1",
                        "--no-git-ignore",
                        "--no-rewrite-rule-ids",
                    ]
                    for config in configs:
                        args += ["--config", str(config)]
                    env["HOME"] = temp
                    result = json.loads(run([*args, "."], base, 2 * 1024 * 1024))
                    ids = [r["check_id"] for r in result["results"]]
                    if any(not re.fullmatch("[a-z0-9-]{1,100}", rid) for rid in ids):
                        raise ValueError("bad rule")
                    record["rules"] = sorted(set(ids))
                    record["findings"] = len(ids)
                    record["partial"] |= bool(result["errors"]) or len(result["paths"]["scanned"]) < record["files"]
                    record["status"] = "findings" if ids else "partial" if record["partial"] else "clean"
        except FileNotFoundError:
            record.update(status="unavailable", partial=True)
        except subprocess.TimeoutExpired:
            record.update(status="timeout", partial=True)
        except Exception:
            record.update(status="error", partial=True)
        with tempfile.NamedTemporaryFile("w", dir=state, delete=False) as tmp:
            json.dump(record, tmp)
        os.replace(tmp.name, dest)


if __name__ == "__main__":
    try:
        os.umask(0o077)
        review(Path.cwd(), Path.home() / ".local/state/agent-skills/closeout")
    except Exception:
        pass
