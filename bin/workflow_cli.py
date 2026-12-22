"""Argument and path checks for local workflow commands."""

import argparse
import subprocess
import sys
from pathlib import Path


class SingleValue(argparse.Action):
    """Reject repeated selectors rather than silently replacing their values."""

    def __call__(self, parser, namespace, values, option_string=None):
        seen = vars(namespace).setdefault("_provided", set())
        if self.dest in seen:
            parser.reject(f"Provide {self.option_strings[0]} only once")
        seen.add(self.dest)
        setattr(namespace, self.dest, values)


def path_value(value):
    if not value.strip():
        raise argparse.ArgumentTypeError("Empty path")
    return Path(value)


class WorkflowParser(argparse.ArgumentParser):
    def __init__(self, description):
        super().__init__(description=description, allow_abbrev=False)

    def error(self, message):
        # argparse may include arbitrary option values in a diagnostic.
        self.reject("Invalid arguments. Check the option names and required values.")

    def reject(self, message):
        super().error(message)

    def single(self, name, **kwargs):
        self.add_argument(name, action=SingleValue, **kwargs)

    def workspace(self, path):
        try:
            root = path.resolve(strict=True)
            if root.is_dir():
                return root
        except (OSError, RuntimeError, ValueError):
            pass
        self.reject("Workspace must be an accessible directory")

    def artifact(self, workspace, path):
        try:
            file = (workspace / path).resolve(strict=True)
            if file.is_relative_to(workspace) and file.is_file():
                return file
        except (OSError, RuntimeError, ValueError):
            pass
        self.reject("Artifact must be a regular file inside the workspace")


def run_workflow(main):
    try:
        return main()
    except (OSError, RuntimeError, UnicodeError, subprocess.SubprocessError):
        print("Workflow failed. Check local file access and command availability.", file=sys.stderr)
        return 1
