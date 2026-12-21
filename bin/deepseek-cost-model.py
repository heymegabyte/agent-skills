#!/usr/bin/env python3
"""Estimate fixed-workload DeepSeek savings using supplied USD rates per million tokens.

The baseline pays uncached input and unscaled output. The alternative applies a
system-prefix hit fraction capped at 95% and a configurable Pro output multiplier.
The fixed tier split is historical. No warmup requests, retries or quality adjustments
are included. Use --prices docs/deepseek-prices.json to reproduce the dated scenario.
Exit 0 for meeting the target, 1 for missing it and 2 for invalid inputs or output.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import tempfile
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from fractions import Fraction
from pathlib import Path

# Fixed workload: (agent, calls, system_prompt_tokens, avg_output_tokens).
# Mix reflects a week of loop work: heavy on implementation/tests, light on
# architecture and security review. Change ONLY with a matching docs update.
DEFAULT_WORKLOAD: list[dict[str, object]] = [
    {"agent": "architect", "calls": 6, "system_tokens": 9000, "output_tokens": 2200},
    {"agent": "security-reviewer", "calls": 8, "system_tokens": 8500, "output_tokens": 1600},
    {"agent": "completeness-checker", "calls": 12, "system_tokens": 8000, "output_tokens": 1200},
    {"agent": "test-writer", "calls": 60, "system_tokens": 6000, "output_tokens": 1500},
    {"agent": "code-simplifier", "calls": 40, "system_tokens": 5500, "output_tokens": 900},
    {"agent": "changelog-generator", "calls": 20, "system_tokens": 3500, "output_tokens": 500},
    {"agent": "visual-qa", "calls": 30, "system_tokens": 7000, "output_tokens": 800},
    {"agent": "content-writer", "calls": 25, "system_tokens": 5000, "output_tokens": 1200},
    {"agent": "deploy-verifier", "calls": 20, "system_tokens": 4500, "output_tokens": 600},
    {"agent": "browser-operator", "calls": 25, "system_tokens": 5000, "output_tokens": 700},
]

JUDGMENT_AGENTS = frozenset({"architect", "security-reviewer", "completeness-checker"})


def number(value, field, *, share=False):
    """Accept decimal numbers without silently coercing strings or booleans."""
    if type(value) not in (int, float, Decimal):
        raise ValueError(f"{field} must be numeric")
    decimal = Decimal(str(value))
    if not decimal.is_finite() or abs(decimal.adjusted()) > 30 or len(decimal.as_tuple().digits) > 100:
        raise ValueError(f"{field} must be finite and within supported precision")
    if decimal < 0 or (share and decimal > 1):
        raise ValueError(f"{field} is outside its allowed range")
    return Fraction(decimal)


@dataclass(frozen=True)
class Prices:
    """USD per million tokens, with fractional discount and output scaling."""

    chat_in: float
    chat_out: float
    pro_in: float
    pro_out: float
    flash_in: float
    flash_out: float
    cache_hit_discount: float = 0.9
    pro_output_multiplier: float = 1.0

    def __post_init__(self):
        for name, value in vars(self).items():
            number(value, name, share=name == "cache_hit_discount")
        if self.pro_output_multiplier <= 0:
            raise ValueError("Pro output multiplier must be positive")

    @classmethod
    def from_dict(cls, d):
        if not isinstance(d, dict):
            raise ValueError("expected a price object")
        try:
            return cls(**{k: v for k, v in d.items() if not k.startswith("_")})
        except TypeError as error:
            raise ValueError("missing or unknown price fields") from error


def tier_of(agent: str) -> str:
    return "pro" if agent in JUDGMENT_AGENTS else "flash"


def validated(item):
    fields = {"agent", "calls", "system_tokens", "output_tokens"}
    if not isinstance(item, dict) or set(item) != fields:
        raise ValueError("expected exactly agent, calls, system_tokens and output_tokens")
    if not isinstance(item["agent"], str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}", item["agent"]):
        raise ValueError("invalid agent name")
    for key in ("calls", "system_tokens", "output_tokens"):
        if type(item[key]) is not int or not 0 <= item[key] <= 2**63 - 1:
            raise ValueError(f"invalid {key}")
    if item["calls"] == 0:
        raise ValueError("calls must be positive")
    return item["agent"], item["calls"], item["system_tokens"], item["output_tokens"]


def model(prices: Prices, workload: list[dict], cache_hit: float, target=0.40) -> dict:
    """Decide the goal with exact ratios and round only the report fields."""
    if not isinstance(workload, list) or not workload:
        raise ValueError("expected a nonempty workload array")
    requested = number(cache_hit, "cache hit", share=True)
    hit = min(requested, Fraction(95, 100))
    goal = number(target, "target", share=True)
    rates = {k: number(v, k) for k, v in vars(prices).items()}
    effective = 1 - hit * rates["cache_hit_discount"]
    before = after = Fraction(0)
    total_calls = flash_calls = 0
    rows = []
    for item in workload:
        agent, calls, system, output = validated(item)
        tier = tier_of(agent)
        total_calls += calls
        if tier == "flash":
            flash_calls += calls
        multiplier = rates["pro_output_multiplier"] if tier == "pro" else 1
        b = calls * (system * rates["chat_in"] + output * rates["chat_out"]) / 1_000_000
        a = calls * (system * effective * rates[tier + "_in"] + output * multiplier * rates[tier + "_out"]) / 1_000_000
        before += b
        after += a
        rows.append(
            {
                "agent": agent,
                "calls": calls,
                "tier": tier,
                "before_usd": float(b),
                "after_usd": float(a),
                "delta_pct": float(round((a - b) * 100 / b, 1)) if b else None,
            }
        )
    if before <= 0:
        raise ValueError("baseline cost must be positive to calculate savings")
    savings = (before - after) / before
    return {
        "cache_hit": float(hit),
        "cache_hit_discount": float(rates["cache_hit_discount"]),
        "requested_cache_hit": float(requested),
        "pro_output_multiplier": float(rates["pro_output_multiplier"]),
        "before_usd": float(before),
        "after_usd": float(after),
        "savings_pct": float(round(savings * 100, 2)),
        "target_pct": float(goal * 100),
        "meets_target": savings >= goal,
        "flash_call_share_pct": round(flash_calls / total_calls * 100, 1),
        "rows": rows,
    }


def money(value):
    return f"${value:.2f}" if value >= 0.01 else f"${value:.6g}"


def render_markdown(result):
    verdict = "MEETS" if result["meets_target"] else "MISSES"
    lines = [
        "# DeepSeek workload estimate",
        "",
        "This scenario excludes warmup calls, retries and differences in answer quality.",
        "The verdict uses unrounded costs. Displayed percentages may round to the same value.",
        "",
        f"- The effective cache hit share is {result['cache_hit']:.2%} (requested {result['requested_cache_hit']:.2%}).",
        f"- Cached input receives a {result['cache_hit_discount']:.2%} discount.",
        f"- Flash handles {result['flash_call_share_pct']}% of calls. The Pro output multiplier is {result['pro_output_multiplier']:g}.",
        f"- Estimated cost changes from {money(result['before_usd'])} to {money(result['after_usd'])}.",
        f"- Modeled savings of {result['savings_pct']:.2f}% **{verdict}** the {result['target_pct']:g}% goal.",
        "",
        "| Agent | Tier | Calls | Before (USD) | After (USD) | Δ |",
        "| --- | --- | ---: | ---: | ---: | ---: |",
    ]
    for row in result["rows"]:
        delta = "n/a" if row["delta_pct"] is None else f"{row['delta_pct']:+.1f}%"
        lines.append(
            f"| {row['agent']} | {row['tier']} | {row['calls']} | {money(row['before_usd'])} | {money(row['after_usd'])} | {delta} |"
        )
    return "\n".join(lines) + "\n"


def unique_object(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError("duplicate JSON key")
        obj[key] = value
    return obj


def read_document(path):
    with path.open(encoding="utf-8") as stream:
        return json.load(stream, parse_float=Decimal, parse_constant=reject_constant, object_pairs_hook=unique_object)


def reject_constant(_):
    raise ValueError("nonfinite JSON value")


def write_report(path, text, inputs):
    if path.is_symlink() or (path.exists() and (not path.is_file() or any(path.samefile(p) for p in inputs))):
        raise ValueError("output must be a separate regular file")
    with tempfile.TemporaryDirectory(dir=path.parent) as folder:
        staged = Path(folder) / "report.md"
        staged.write_text(text, encoding="utf-8")
        os.replace(staged, path)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument(
        "--prices",
        required=True,
        type=Path,
        help="USD rates per million tokens and optional cache_hit_discount (default 0.90)",
    )
    parser.add_argument("--workload", type=Path, help="JSON array of agent rows")
    parser.add_argument("--cache-hit", default="0.91", help="system token share between 0 and 1, capped at 0.95")
    parser.add_argument("--pro-output-multiplier", help="positive ratio overriding the rate file")
    parser.add_argument("--target", default="0.40", help="fractional savings goal, default 0.40")
    output = parser.add_mutually_exclusive_group()
    output.add_argument("--json", action="store_true")
    output.add_argument("--out", type=Path, help="write Markdown to a separate file")
    args = parser.parse_args(argv)
    try:
        prices = Prices.from_dict(read_document(args.prices))
        if args.pro_output_multiplier is not None:
            prices = Prices(**{**vars(prices), "pro_output_multiplier": Decimal(args.pro_output_multiplier)})
        workload = read_document(args.workload) if args.workload else DEFAULT_WORKLOAD
        result = model(prices, workload, Decimal(args.cache_hit), Decimal(args.target))
        if args.json:
            print(json.dumps(result, indent=2, sort_keys=True, allow_nan=False))
        elif args.out:
            write_report(args.out, render_markdown(result), [p for p in (args.prices, args.workload) if p])
        else:
            print(render_markdown(result), end="")
    except (OSError, ValueError, InvalidOperation, OverflowError, RecursionError) as exc:
        print(f"deepseek-cost-model: {exc}", file=sys.stderr)
        return 2
    return 0 if result["meets_target"] else 1


if __name__ == "__main__":
    sys.exit(main())
