"""Extract a private-output-free receipt from the native Claude eval stream."""

import json

USAGE_FIELDS = (
    "input_tokens",
    "cache_creation_input_tokens",
    "cache_read_input_tokens",
    "output_tokens",
)


def parse_turn(stream, command, expected_answer, exit_code, wall_seconds):
    """Return measurements and the tool bytes for in-memory recovery grading."""
    events = [json.loads(line) for line in stream.splitlines() if line.strip()]
    initial = [row for row in events if (row.get("type"), row.get("subtype")) == ("system", "init")]
    terminal = [row for row in events if row.get("type") == "result"]
    if len(initial) != 1 or len(terminal) != 1:
        raise ValueError("Claude eval stream lacks a unique initialization or result")
    session = initial[0]["session_id"]
    result = terminal[0]
    if result["session_id"] != session:
        raise ValueError("Claude eval result belongs to a different session")

    calls = []
    responses = []
    for event in events:
        if event.get("session_id") != session or event.get("type") not in ("assistant", "user"):
            continue
        for item in event["message"]["content"]:
            if item.get("type") == "tool_use":
                calls.append(item)
            if item.get("type") == "tool_result":
                responses.append(item)

    matched = (
        len(calls) == 1 and len(responses) == 1
        and calls[0].get("name") == "Bash"
        and calls[0].get("input", {}).get("command") == command
        and responses[0].get("tool_use_id") == calls[0]["id"]
        and responses[0].get("is_error") is False
        and isinstance(responses[0].get("content"), str)
    )
    output = responses[0]["content"].encode() if matched else None
    usage = result.get("usage") or {}
    answer = result.get("result")
    normalized = answer.strip() if isinstance(answer, str) else ""
    if not normalized:
        answer_state = "missing"
    elif normalized == expected_answer:
        answer_state = "exact"
    elif expected_answer in normalized:
        answer_state = "extra-text"
    else:
        answer_state = "marker-absent"
    correct_answer = answer_state == "exact"
    marker_visible = output is not None and expected_answer.encode() in output
    return {
        "model": initial[0]["model"],
        "exit": exit_code,
        "wall_seconds": wall_seconds,
        "tool_calls": len(calls),
        "tool_bytes": len(output) if output is not None else None,
        "expected_answer_visible": marker_visible,
        "exact_answer": correct_answer,
        "answer_state": answer_state,
        "usage": {
            key: usage[key] if type(usage.get(key)) is int and usage[key] >= 0 else None
            for key in USAGE_FIELDS
        },
        "task_passed": (
            matched and exit_code == 0 and result.get("is_error") is False
            and result.get("subtype") == "success"
            and marker_visible and correct_answer
        ),
    }, output
