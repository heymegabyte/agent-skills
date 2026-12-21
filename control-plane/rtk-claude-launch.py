#!/usr/bin/env python3
"""Launch Claude with an opt-in, process-scoped Bash output hook."""

import json
import os
import shlex
import shutil
import sys
from pathlib import Path

from rtk_artifacts import Artifacts, create_run


def overlay(environment):
    binary = shutil.which("rtk")
    if not binary:
        raise OSError("RTK executable unavailable")
    adapter = Path(__file__).resolve().with_name("rtk-claude.py")
    if not adapter.is_file():
        raise OSError("Claude RTK hook unavailable")
    store = environment.get("EMDASH_RTK_STORE")
    if store:
        if not Path(store).is_absolute():
            raise ValueError("RTK store must be absolute")
        directory = Artifacts(store).directory
    else:
        root = environment.get("EMDASH_RTK_STORE_ROOT", "")
        if not Path(root).is_absolute():
            raise ValueError("RTK store root must be absolute")
        directory = create_run(root, os.getpid())
    environment["EMDASH_RTK_BIN"] = str(Path(binary).absolute())
    environment["EMDASH_RTK_STORE"] = str(directory)
    print(f"rtk: Claude recovery store {directory}", file=sys.stderr)
    command = shlex.join([sys.executable, str(adapter)])
    return json.dumps(
        {
            "hooks": {
                "PostToolUse": [
                    {
                        "matcher": "Bash",
                        "hooks": [{"type": "command", "command": command, "timeout": 8}],
                    }
                ]
            },
        }
    )


def main():
    claude = shutil.which("claude")
    if not claude:
        print("Claude executable unavailable", file=sys.stderr)
        return 127
    args = sys.argv[1:]
    flags = args[: args.index("--")] if "--" in args else args
    environment = os.environ.copy()
    has_settings = any(arg == "--settings" or arg.startswith("--settings=") for arg in flags)
    if (
        environment.get("RTK_DISABLED") != "1"
        and not has_settings
        and not {"--help", "-h", "--version", "-v", "--safe-mode"}.intersection(flags)
    ):
        try:
            args = ["--settings", overlay(environment), *args]
        except (OSError, ValueError):
            print("rtk: Claude presentation unavailable for this launch", file=sys.stderr)
    if environment.get("EMDASH_RTK_LIVE_EVAL") == "1":
        wrapper = Path(__file__).resolve().parents[1] / "bin/with-subscription-cli.sh"
        os.execve("/bin/bash", ["bash", str(wrapper), "claude", *args], environment)
    os.execve(claude, [claude, *args], environment)


if __name__ == "__main__":
    raise SystemExit(main())
