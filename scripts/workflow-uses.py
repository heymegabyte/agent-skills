"""Return the source spans of job and step action references without constructing objects."""

import json
import sys

import yaml


def mapping(node):
    if not isinstance(node, yaml.MappingNode):
        raise ValueError("expected mapping")
    result = {}
    for key, value in node.value:
        if not isinstance(key, yaml.ScalarNode) or key.value in result or key.value == "<<":
            raise ValueError("ambiguous key")
        result[key.value] = value
    return result


def references(source):
    root = mapping(yaml.compose(source, Loader=yaml.BaseLoader))
    jobs = mapping(root["jobs"])
    if not jobs:
        raise ValueError("empty workflow")
    spans = {}
    for job in jobs.values():
        fields = mapping(job)
        steps = fields.get("steps", yaml.SequenceNode("seq", []))
        if not isinstance(steps, yaml.SequenceNode):
            raise ValueError("expected steps")
        for item in [fields, *map(mapping, steps.value)]:
            if "uses" not in item:
                continue
            ref = item["uses"]
            if not isinstance(ref, yaml.ScalarNode):
                raise ValueError("expected scalar")
            start, end = ref.start_mark.index, ref.end_mark.index
            spans[start] = [ref.value, start, end, ref.start_mark.line + 1]
    return list(spans.values())


if __name__ == "__main__":
    print(json.dumps(references(sys.stdin.buffer.read().decode("utf-8"))))
