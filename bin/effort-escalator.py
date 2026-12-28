#!/usr/bin/env python3
"""effort-escalator.py — pick a reasoning effort level from the task text.

Offline keyword classifier for issue #6. The run wrapper in
``bin/deepseek-routing.sh`` reads the plain level and requests an OpenCode
variant. Actual support depends on the selected model and client. The hook
subcommand is an adapter for user-configured integrations.

Classify by the strongest matching tier, in this order:
  max     architecture, refactoring, security, billing, incidents
  high    implementation, feature work, integration, test suites
  low     renaming, formatting, documentation-only work, version bumps
  medium  neutral or empty text (neutral text over 1,200 characters is high)

The numeric score is a weighted sum of distinct matches for diagnostics.
It can be negative even for a maximum-effort task. Repeated keywords count
once, and matches retain their configured spelling.

CLI::

    effort-escalator.py classify "refactor the auth middleware"
    effort-escalator.py classify --json "..."
    printf '%s\\n' '{"prompt":"rename a variable"}' | effort-escalator.py hook
    effort-escalator.py levels          # list accepted levels

Exit codes: 0 for classification, hook and level results, 2 for usage errors.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass, field

LEVELS = ("low", "medium", "high", "max")
DEFAULT_LEVEL = "medium"

# The keyword order determines the order of the reported matches.
KEYWORDS: dict[str, tuple[str, ...]] = {
    "max": (
        "architect",
        "architecture",
        "refactor",
        "security",
        "vulnerability",
        "cve",
        "exploit",
        "threat model",
        "auth",
        "authentication",
        "authorization",
        "oauth",
        "payment",
        "billing",
        "stripe",
        "debug",
        "root cause",
        "race condition",
        "deadlock",
        "concurrency",
        "migration",
        "schema change",
        "data loss",
        "incident",
        "outage",
        "regression",
        "multi-file",
        "cross-cutting",
        "prove",
        "correctness",
    ),
    "low": (
        "rename",
        "renaming",
        "format",
        "formatting",
        "reformat",
        "lint",
        "linting",
        "typo",
        "typos",
        "whitespace",
        "changelog",
        "release notes",
        "comment",
        "comments",
        "docstring",
        "docs only",
        "bump version",
        "version bump",
        "sort imports",
        "dead code",
        "move file",
    ),
    "high": (
        "implement",
        "add feature",
        "feature",
        "integrate",
        "write tests",
        "test suite",
        "component",
    ),
}

# Diagnostic weights are independent of the level decision.
WEIGHTS = {"max": 3, "high": 1, "low": -1}
LONG_PROMPT = 1200


def _compile(pattern: str) -> re.Pattern[str]:
    # Support both "docs-only" and "docs only", retaining token boundaries.
    phrase = r"(?:-|\s+)".join(re.escape(part) for part in re.split(r"[ -]", pattern))
    return re.compile(r"(?<![\w-])" + phrase + r"(?![\w-])", re.IGNORECASE)


_COMPILED = {tier: [(kw, _compile(kw)) for kw in kws] for tier, kws in KEYWORDS.items()}


@dataclass
class Decision:
    level: str
    score: int
    matches: dict[str, list[str]] = field(default_factory=dict)
    text_length: int = 0

    def as_dict(self) -> dict[str, object]:
        return {
            "level": self.level,
            "score": self.score,
            "matches": self.matches,
            "text_length": self.text_length,
        }


def classify(text: str) -> Decision:
    """Return the effort level for ``text`` plus the evidence that produced it."""
    text = text or ""
    matches: dict[str, list[str]] = {}
    score = 0
    for tier, kws in _COMPILED.items():
        hits = [kw for kw, rx in kws if rx.search(text)]
        if hits:
            matches[tier] = hits
            score += WEIGHTS[tier] * len(hits)

    level = next((tier for tier in reversed(LEVELS) if tier in matches), DEFAULT_LEVEL)
    if not matches and len(text) > LONG_PROMPT:
        level = "high"

    return Decision(level=level, score=score, matches=matches, text_length=len(text))


def _text_from_hook_payload(payload: dict) -> str:
    """Extract the task text from a Claude-style hook payload (best effort)."""
    for key in ("prompt", "user_prompt", "message", "task"):
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value
    tool_input = payload.get("tool_input")
    if isinstance(tool_input, dict):
        for key in ("prompt", "task", "command", "description"):
            value = tool_input.get(key)
            if isinstance(value, str) and value.strip():
                return value
    # Session ids, paths and other incidental metadata are not task text.
    return ""


def _hook_text() -> str:
    try:
        # A stream BOM would make json.loads reject the object and score its metadata.
        raw = sys.stdin.read().removeprefix("\ufeff")
    except (OSError, UnicodeError):
        return ""
    try:
        # Ignore numeric metadata without converting arbitrary integers.
        payload = json.loads(raw, parse_int=lambda _: None)
    except json.JSONDecodeError:
        return raw if raw.strip() else ""
    except RecursionError:
        return ""
    if isinstance(payload, dict):
        return _text_from_hook_payload(payload)
    return payload if isinstance(payload, str) else ""


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Classify task text into an effort level.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_classify = sub.add_parser("classify", help="classify the given text")
    p_classify.add_argument("text", nargs="+")
    p_classify.add_argument("--json", action="store_true", help="emit a JSON envelope")

    p_hook = sub.add_parser("hook", help="read a hook payload JSON from stdin")
    p_hook.add_argument("--json", action="store_true", help="emit a JSON envelope")

    sub.add_parser("levels", help="list accepted effort levels")

    args = parser.parse_args(argv)

    if args.cmd == "levels":
        print("\n".join(LEVELS))
        return 0

    if args.cmd == "classify":
        text = " ".join(args.text)
    else:
        text = _hook_text()

    decision = classify(text)
    if getattr(args, "json", False):
        print(json.dumps(decision.as_dict(), sort_keys=True))
    else:
        print(decision.level)
    return 0


if __name__ == "__main__":
    sys.exit(main())
