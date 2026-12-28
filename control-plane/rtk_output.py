"""Apply RTK to completed shell output without invoking the original command."""

import json
import os
import re
import subprocess

LITERAL = r"(?:[A-Za-z0-9_./-]+|'[^':\r\n]*')"
PATTERNS = (
    (re.compile(rf"rg -nH -- {LITERAL}(?: {LITERAL})+"), "rg"),
    (re.compile(r"git status(?: --(?:long|branch))?"), "git-status"),
    (re.compile(r"(?:pnpm exec )?tsc --noEmit"), "tsc"),
    (re.compile(r"(?:pnpm exec )?vitest run"), "vitest"),
)
EXACT_INVOCATION = re.compile(
    r"(?:^|\s)(?:--porcelain(?:=\S+)?|--print0|--null|-z|--json(?:=\S+)?"
    r"|--reporter(?:=|\s+)(?:json|junit|csv)|--format(?:=|\s+)(?:json|csv)"
    r"|--binary)(?=\s|$)|^git (?:diff|format-patch|show)(?:\s|$)"
    r"|^(?:tofu|terraform) (?:plan|show)(?:\s|$)|[|<>]"
)
DIAGNOSTIC = re.compile(
    r"(?im)^\s*(?:(?:warning|error|fatal|notice)\b|(?:npm|pnpm)\s+(?:warn|error)\b"
    r"|[!(]node:\d+\)?[^\n]*warning\b|stderr:)"
)
RG_MATCH_LINE = re.compile(r"[^:\r\n]+:[0-9]+:.*")
ANSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
MAX_BYTES = 512 * 1024
# The post-execution adapter owns interception and does not use rtk init.
# The pinned CLI emits this notice once for a fresh profile.
NATIVE_HOOK_NOTICE = b"[rtk] /!\\ No hook installed \xe2\x80\x94 run `rtk init -g` for automatic token savings\n"
ARTIFACT_LABEL = b"\n\nRaw output artifact: "


COMMAND_FAMILIES = (
    "wrangler",
    "nx",
    "storybook",
    "openspec",
    "mise",
    "git",
    "gh",
    "pnpm",
    "npm",
    "tsc",
    "eslint",
    "vitest",
    "jest",
    "playwright",
    "rg",
    "sed",
    "tail",
    "wc",
    "other",
)
FAMILY_PREFIX = re.compile(
    r"^(?:(?:pnpm exec|npx|bunx|mise exec --) )?(" + "|".join(COMMAND_FAMILIES[:-1]) + r")(?= |$)"
)


def command_family(command):
    if re.search(r"[|;&<>\n]", command):
        return "other"
    match = FAMILY_PREFIX.match(command)
    return match[1] if match else "other"


def run_binding(identity, source):
    """Accept safe launcher metadata without treating it as authorization."""
    if source not in ("paperclip-process", "paperclip-prompt", "fleet-request", "gateway-local"):
        return {}
    if not isinstance(identity, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,127}", identity):
        return {}
    if source in ("paperclip-process", "paperclip-prompt") and not re.fullmatch(
        r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", identity
    ):
        return {}
    return {"launcher_run_id": identity, "launcher_run_source": source}


def receipt_provenance(record):
    provenance = {}
    for field, pattern in (("policy_sha256", r"[0-9a-f]{64}"), ("rtk_version", r"[0-9]+\.[0-9]+\.[0-9]+")):
        value = record.get(field)
        if isinstance(value, str) and len(value) <= 64 and re.fullmatch(pattern, value):
            provenance[field] = value
    return provenance


def present(
    command, raw, *, exit_code, truncated, binary, retain, diagnose=None, recovery_store=None, preview_limit=None
):
    """Return presentation bytes and a classification.

    The caller keeps authority over the process result. The retain callback
    stores complete bytes privately and returns a safe opaque artifact ID.
    """

    def degraded(reason):
        if diagnose is not None:
            diagnose(reason)
        return raw, "degraded"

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
        # OpenCode may combine shell diagnostics with an otherwise successful search.
        # The indexed ripgrep filter only understands filename:line:match records.
        if filter_name == "rg" and any(not RG_MATCH_LINE.fullmatch(line) for line in text.splitlines()):
            return raw, "raw"
    except UnicodeError:
        return degraded("invalid-utf8")
    # This filter receives already completed output. Recovery belongs to the
    # caller's bounded artifact store, so avoid a second host-wide copy.
    filter_env = dict(os.environ, RTK_RECALL="0", RTK_TEE="0")
    try:
        result = subprocess.run(
            [binary, "pipe", "--filter", filter_name],
            input=raw,
            capture_output=True,
            timeout=3,
            env=filter_env,
        )
        if result.returncode:
            return degraded("filter-exit")
        if result.stderr not in {b"", NATIVE_HOOK_NOTICE}:
            return degraded("filter-stderr")
        if b"\x00" in result.stdout or len(result.stdout) > MAX_BYTES:
            return degraded("filter-exit")
        result.stdout.decode("utf-8")
        preview = result.stdout.rstrip(b"\n")
        suffix = b""
        if filter_name == "rg":
            # The upstream filter may show only the first matches.
            suffix += b"\n\nFinal raw match:\n" + raw.rstrip(b"\n").rsplit(b"\n", 1)[-1]
        if recovery_store is not None:
            location = json.dumps(str(recovery_store)).encode()
            suffix += b"\n\nRecovery store: " + location
        if preview_limit is not None:
            omission = b"\n[Additional preview lines omitted]"
            available = preview_limit - len(suffix) - len(ARTIFACT_LABEL) - 129
            if len(preview) > available:
                cutoff = preview.rfind(b"\n", 0, max(0, available - len(omission)))
                if cutoff <= 0:
                    return raw, "unchanged"
                preview = preview[:cutoff] + omission
        preview += suffix
        if not result.stdout.strip() or len(preview) + len(ARTIFACT_LABEL) + 129 >= len(raw):
            return raw, "unchanged"
    except subprocess.TimeoutExpired:
        return degraded("filter-timeout")
    except OSError:
        return degraded("filter-spawn")
    except UnicodeError:
        return degraded("invalid-utf8")
    try:
        reference = retain(raw)
    except OSError:
        return degraded("storage-unavailable")
    if not isinstance(reference, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{8,128}", reference):
        return degraded("invalid-reference")
    return preview + ARTIFACT_LABEL + reference.encode() + b"\n", "filtered"
