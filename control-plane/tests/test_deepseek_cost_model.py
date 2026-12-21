"""Tests for bin/deepseek-cost-model.py — issue #6 workload measurement."""

import importlib.util
import json
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "bin/deepseek-cost-model.py"
PRICES = ROOT / "docs/deepseek-prices.json"


def _load():
    spec = importlib.util.spec_from_file_location("deepseek_cost_model", SCRIPT)
    loaded = importlib.util.module_from_spec(spec)
    sys.modules["deepseek_cost_model"] = loaded
    assert spec.loader is not None
    spec.loader.exec_module(loaded)
    return loaded


mod = _load()


def _prices():
    return mod.Prices.from_dict(json.loads(PRICES.read_text()))


def test_default_workload_meets_goal():
    result = mod.model(_prices(), mod.DEFAULT_WORKLOAD, 0.91)
    assert result["savings_pct"] >= 40.0


def _flat_prices():
    """Snapshot rates with the Pro output multiplier neutralised.

    Isolates the rate lever from the reasoning-token lever.
    """
    return mod.Prices(**{**_prices().__dict__, "pro_output_multiplier": 1.0})


def test_routing_only_saves_nothing_at_flat_rates():
    """In this historical snapshot, pro and flash bill identically.

    Tier routing is a latency and output-volume lever, not a rate lever. This
    test pins that truth so nobody re-derives a routing percentage from a
    fictional price spread (the earlier docs claimed 34.5% this way).
    """
    prices = _flat_prices()
    assert prices.pro_in == prices.flash_in
    assert prices.pro_out == prices.flash_out
    result = mod.model(prices, mod.DEFAULT_WORKLOAD, 0.0)
    assert result["savings_pct"] == pytest.approx(0.0, abs=0.05)


def test_all_savings_come_from_cache():
    """Flat output rates: the 40% goal is carried entirely by prompt caching."""
    prices = _flat_prices()
    cold = mod.model(prices, mod.DEFAULT_WORKLOAD, 0.0)["savings_pct"]
    warm = mod.model(prices, mod.DEFAULT_WORKLOAD, 0.91)["savings_pct"]
    assert cold == pytest.approx(0.0, abs=0.05)
    assert warm >= 60.0


def test_truncated_output_scenario_still_meets_goal():
    """The truncated sample is a sensitivity scenario for this workload."""
    prices = _prices()
    assert prices.pro_output_multiplier == pytest.approx(7.1)
    warm = mod.model(prices, mod.DEFAULT_WORKLOAD, 0.916)
    assert warm["savings_pct"] >= 40.0
    assert warm["savings_pct"] < mod.model(_flat_prices(), mod.DEFAULT_WORKLOAD, 0.916)["savings_pct"]


def test_pro_output_multiplier_raises_pro_cost():
    """A reasoner that bills extra reasoning tokens must show up as higher cost."""
    base = _prices()
    costs = {}
    for multiplier in (1.0, 2.0):
        prices = mod.Prices(**{**base.__dict__, "pro_output_multiplier": multiplier})
        costs[multiplier] = mod.model(prices, mod.DEFAULT_WORKLOAD, 0.91)["after_usd"]
    assert costs[2.0] > costs[1.0]


def test_judgment_agents_stay_pro():
    assert mod.tier_of("architect") == "pro"
    assert mod.tier_of("security-reviewer") == "pro"
    assert mod.tier_of("completeness-checker") == "pro"
    assert mod.tier_of("visual-qa") == "flash"


def test_cache_never_increases_cost():
    prices = _prices()
    workload = [{"agent": "test-writer", "calls": 10, "system_tokens": 20000, "output_tokens": 1000}]
    cold = mod.model(prices, workload, 0.0)["after_usd"]
    warm = mod.model(prices, workload, 0.91)["after_usd"]
    assert warm < cold


def test_cache_hit_is_clamped():
    result = mod.model(_prices(), mod.DEFAULT_WORKLOAD, 1.0)
    assert result["cache_hit"] == 0.95


def test_missing_price_keys_rejected():
    with pytest.raises(ValueError):
        mod.Prices.from_dict({"chat_in": 1})


def test_cli_requires_prices():
    out = subprocess.run([sys.executable, str(SCRIPT)], capture_output=True, text=True)
    assert out.returncode == 2


def test_cli_json_and_exit_code():
    out = subprocess.run(
        [sys.executable, str(SCRIPT), "--prices", str(PRICES), "--json", "--target", "0.99"],
        capture_output=True,
        text=True,
    )
    assert out.returncode == 1  # unreachable target → MISSES
    payload = json.loads(out.stdout)
    assert {"before_usd", "after_usd", "savings_pct", "rows"} <= payload.keys()


def invoke(*args, prices=PRICES):
    return subprocess.run(
        [sys.executable, str(SCRIPT), "--prices", str(prices), *map(str, args)],
        text=True,
        capture_output=True,
        timeout=10,
    )


@pytest.mark.parametrize(
    "output,expected", [("0.60001", False), ("0.6000000000000000001", False), ("0.6", True), ("0.59999", True)]
)
def test_exact_target_in_all_outputs(tmp_path, output, expected):
    price = tmp_path / "rates.json"
    price.write_text('{"chat_in":1,"chat_out":1,"pro_in":1,"pro_out":1,"flash_in":1,"flash_out":' + output + "}")
    workload = tmp_path / "work.json"
    workload.write_text('[{"agent":"test-writer","calls":1,"system_tokens":0,"output_tokens":1}]')
    args = ["--workload", workload, "--target", "0.4"]
    result = invoke(*args, "--json", prices=price)
    report = invoke(*args, prices=price)
    assert result.returncode == report.returncode == int(not expected)
    payload = json.loads(result.stdout)
    assert payload["savings_pct"] == 40
    assert payload["meets_target"] is expected
    assert ("**MEETS**" if expected else "**MISSES**") in report.stdout


@pytest.mark.parametrize(
    "key,value",
    [
        ("chat_in", -1),
        ("pro_out", True),
        ("flash_in", float("nan")),
        ("chat_out", None),
        ("cache_hit_discount", 1.1),
        ("cache_hit_discount", -0.1),
        ("pro_output_multiplier", 0),
        ("flash_out", "0.5"),
        ("cache_discount", 0.7),
    ],
)
def test_invalid_price(key, value):
    with pytest.raises(ValueError):
        mod.Prices.from_dict({**json.loads(PRICES.read_text()), key: value})


@pytest.mark.parametrize(
    "row",
    [
        {},
        None,
        {"calls": False},
        {"calls": 1.5},
        {"calls": 0},
        {"output_tokens": -1},
        {"system_tokens": "1"},
        {"agent": "bad|row"},
        {"agent": "new\nline"},
        {"agent": False},
    ],
)
def test_invalid_workload(row):
    item = {**mod.DEFAULT_WORKLOAD[0], **row} if row else row
    with pytest.raises(ValueError):
        mod.model(_prices(), [item], 0.91)


@pytest.mark.parametrize(
    "args",
    [
        ["--target", "nan"],
        ["--target", "-1"],
        ["--target", "1.1"],
        ["--cache-hit", "inf"],
        ["--cache-hit", "-0.01"],
        ["--cache-hit", "1.1"],
        ["--pro-output-multiplier", "NaN"],
        ["--json"],
    ],
)
def test_bad_arguments_preserve_output(tmp_path, args):
    path = tmp_path / "result.md"
    path.write_text("original")
    result = invoke(*args, "--out", path)
    assert result.returncode == 2 and not result.stdout
    assert "Traceback" not in result.stderr
    assert path.read_text() == "original"


@pytest.mark.parametrize("text", ["null", "[]", "{}", "[null]", '[{"calls":1,"calls":2}]', "[NaN]", "[1e999999]"])
def test_bad_documents(tmp_path, text):
    path = tmp_path / "work.json"
    path.write_text(text)
    result = invoke("--workload", path, "--json")
    assert result.returncode == 2 and not result.stdout
    assert "Traceback" not in result.stderr


def test_protect_inputs_and_output_links(tmp_path):
    path = tmp_path / "rates.json"
    path.write_bytes(PRICES.read_bytes())
    link = tmp_path / "report"
    link.symlink_to(path)
    for out in (link, path, tmp_path, tmp_path / "missing" / "report"):
        result = invoke("--out", out, prices=path)
        assert result.returncode == 2
        assert "Traceback" not in result.stderr
        assert path.read_bytes() == PRICES.read_bytes()
    output = tmp_path / "report.md"
    result = invoke("--out", output, prices=path)
    assert result.returncode == 0 and not result.stdout
    assert output.read_text() == invoke(prices=path).stdout


@pytest.mark.parametrize(
    "hit,multiplier,savings", [(0, 1, 0), (0.916, 1, 64.66), (0.916, 7.1, 44.21), (0.916, 11.5, 29.47)]
)
def test_documented_sensitivity(hit, multiplier, savings):
    result = invoke("--cache-hit", hit, "--pro-output-multiplier", multiplier, "--json")
    assert result.returncode == int(savings < 40)
    payload = json.loads(result.stdout)
    assert payload["savings_pct"] == savings
    assert payload["pro_output_multiplier"] == multiplier
    assert sum(row["calls"] for row in payload["rows"]) == 246


def test_duplicate_price_would_otherwise_be_valid(tmp_path):
    path = tmp_path / "rates.json"
    path.write_text('{"chat_in":99,' + PRICES.read_text()[1:])
    result = invoke("--json", prices=path)
    assert result.returncode == 2
    assert "duplicate" in result.stderr


def test_defaults_and_zero_baseline(tmp_path):
    six = dict.fromkeys(("chat_in", "chat_out", "flash_in", "flash_out", "pro_in", "pro_out"), 1)
    path = tmp_path / "rates.json"
    path.write_text(json.dumps(six))
    result = json.loads(invoke("--json", prices=path).stdout)
    assert result["cache_hit_discount"] == 0.9
    assert "90.00% discount" in invoke(prices=path).stdout
    path.write_text(json.dumps({**six, "chat_in": 0, "chat_out": 0}))
    assert invoke("--json", prices=path).returncode == 2


def test_exact_setting_and_capped_hit(tmp_path):
    document = tmp_path / "work.json"
    document.write_text('[{"agent":"test-writer","calls":1,"system_tokens":1000000,"output_tokens":0}]')
    result = invoke("--workload", document, "--json", "--cache-hit", "1", "--target", "0.85500000000000000001")
    assert result.returncode == 1
    payload = json.loads(result.stdout)
    assert payload["requested_cache_hit"] == 1
    assert payload["cache_hit"] == 0.95
    assert payload["after_usd"] == pytest.approx(0.0406)
    assert payload["meets_target"] is False
    assert invoke("--workload", document, "--target", "0.855", "--cache-hit", "1").returncode == 0
