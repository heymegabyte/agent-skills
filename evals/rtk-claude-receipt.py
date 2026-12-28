"""Extract a private-output-free receipt from the native Claude eval stream."""

import json
import re

USAGE_FIELDS = (
    "input_tokens",
    "cache_creation_input_tokens",
    "cache_read_input_tokens",
    "output_tokens",
)


def unique_fields(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate Claude stream field")
    return result


def parse_turn(stream, command, expected_answer, exit_code, wall_seconds, *, sessions=None):
    """Return measurements and the tool bytes for in-memory recovery grading."""
    events = [json.loads(line, object_pairs_hook=unique_fields) for line in stream.splitlines() if line.strip()]
    if not all(isinstance(row, dict) for row in events):
        raise ValueError("Invalid Claude stream event")
    initial = [row for row in events if (row.get("type"), row.get("subtype")) == ("system", "init")]
    terminal = [row for row in events if row.get("type") == "result"]
    if len(initial) != 1 or len(terminal) != 1:
        raise ValueError("Claude eval stream lacks a unique initialization or result")
    session = initial[0].get("session_id")
    model = initial[0].get("model")
    if not isinstance(session, str) or not session.strip() or (sessions is not None and session in sessions):
        raise ValueError("Missing or repeated Claude session")
    if not isinstance(model, str) or not re.fullmatch(r"claude-sonnet-[a-zA-Z0-9._-]{1,64}", model):
        raise ValueError("Expected a resolved Claude Sonnet model")
    if sessions is not None:
        sessions.add(session)
    result = terminal[0]
    calls = []
    responses = []
    active = False
    for event in events:
        role = event.get("type")
        if event.get("session_id", session) != session:
            raise ValueError("Mixed Claude sessions")
        if role not in ("assistant", "user", "result") and event is not initial[0]:
            continue
        if "session_id" not in event:
            raise ValueError("Missing Claude session")
        if event.get("parent_tool_use_id") is not None:
            raise ValueError("Unexpected nested Claude event")
        if event is initial[0]:
            active = True
            continue
        if not active:
            raise ValueError("Out-of-order Claude event")
        if event is result:
            active = False
            continue
        message = event["message"]
        if role == "assistant" and message.get("model", model) != model:
            raise ValueError("Claude model changed")
        for item in message["content"]:
            if item.get("type") == "tool_use":
                if role != "assistant" or responses:
                    raise ValueError("Unexpected tool call")
                calls.append(item)
            if item.get("type") == "tool_result":
                if role != "user" or not calls:
                    raise ValueError("Unexpected tool response")
                responses.append(item)

    matched = (
        len(calls) == 1
        and len(responses) == 1
        and isinstance(calls[0].get("id"), str)
        and bool(calls[0]["id"].strip())
        and calls[0].get("input", {}).get("run_in_background", False) is False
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
        "usage": {key: usage[key] if type(usage.get(key)) is int and usage[key] >= 0 else None for key in USAGE_FIELDS},
        "task_passed": (
            matched
            and exit_code == 0
            and result.get("is_error") is False
            and result.get("subtype") == "success"
            and marker_visible
            and correct_answer
        ),
    }, output
