"""Parse the exact profile bytes used by the fleet planner, in one batch."""

import json
import sys

from skill_metadata import decode_header


def parse_profile(profile):
    path, markdown = profile
    lines = markdown.splitlines()
    if not lines or lines[0] != "---":
        raise ValueError("missing frontmatter")
    fields = decode_header(path, lines[1 : lines.index("---", 1)])
    skills = fields.get("skills", [])
    if not isinstance(skills, list) or not all(isinstance(s, str) and s.strip() for s in skills):
        raise ValueError("invalid agent skills")
    return dict(name=fields["name"], skills=skills)


if __name__ == "__main__":
    json.dump([parse_profile(row) for row in json.load(sys.stdin)], sys.stdout)
