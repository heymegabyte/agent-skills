"""Apply RTK to completed shell output without invoking the original command."""

import os
import re
import subprocess


LITERAL = r"(?:[A-Za-z0-9_./-]+|'[^':\r\n]*')"
PATTERNS = (
    (re.compile(rf"rg -nH -- {LITERAL} {LITERAL}"), "rg"),
    (re.compile(r"git status(?: --(?:long|branch))?"), "git-status"),
    (re.compile(r"(?:pnpm exec )?tsc --noEmit"), "tsc"),
    (re.compile(r"(?:pnpm exec )?vitest run"), "vitest"),
)
EXACT_INVOCATION = re.compile(
    r"(?:^|\s)(?:--porcelain(?:=\S+)?|--print0|--null|-z|--json(?:=\S+)?"
    r"|--reporter(?:=|\s+)(?:json|junit|csv)|--format(?:=|\s+)(?:json|csv)"
    r"|--binary)(?=\s|$)|^git (?:diff|format-patch)(?:\s|$)|[|<>]"
)
DIAGNOSTIC = re.compile(
    r"(?im)^\s*(?:(?:warning|error|fatal|notice)\b|(?:npm|pnpm)\s+(?:warn|error)\b"
    r"|[!(]node:\d+\)?[^\n]*warning\b|stderr:)"
)
ANSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
MAX_BYTES = 512 * 1024
ARTIFACT_LABEL = b"\n\nRaw output artifact: "


def present(command, raw, *, exit_code, truncated, binary, retain):
    """Return presentation bytes and a classification.

    The caller keeps authority over the process result. The retain callback
    stores complete bytes privately and returns a safe opaque artifact ID.
    """
    if os.environ.get("RTK_DISABLED") == "1":
        return raw, "disabled"
    if EXACT_INVOCATION.search(command) or b"\0" in raw:
        return raw, "exact"
    if exit_code != 0 or truncated or not raw or len(raw) > MAX_BYTES:
        return raw, "raw"
    filter_name = next((name for pattern, name in PATTERNS if pattern.fullmatch(command)), None)
    if filter_name is None:
        return raw, "unqualified"
    try:
        text = ANSI.sub("", raw.decode("utf-8"))
        if text.lstrip().startswith(("{", "[", "<?xml")):
            return raw, "exact"
        if DIAGNOSTIC.search(text):
            return raw, "raw"
        result = subprocess.run(
            [binary, "pipe", "--filter", filter_name],
            input=raw,
            capture_output=True,
            timeout=3,
        )
        if result.returncode or result.stderr:
            return raw, "degraded"
        result.stdout.decode("utf-8")
        if (
            not result.stdout.strip()
            or len(result.stdout) + len(ARTIFACT_LABEL) + 129 >= len(raw)
        ):
            return raw, "unchanged"
        reference = retain(raw)
        if not isinstance(reference, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{8,128}", reference):
            return raw, "degraded"
    except (OSError, subprocess.SubprocessError, UnicodeError):
        return raw, "degraded"
    return result.stdout.rstrip(b"\n") + ARTIFACT_LABEL + reference.encode() + b"\n", "filtered"
