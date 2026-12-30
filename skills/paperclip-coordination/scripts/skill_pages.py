"""Read one saved Paperclip skill file through an authorized load_skill callback or offline JSONL."""
import argparse
import hashlib
import json
import sys
from pathlib import Path
from uuid import UUID

MAX_BYTES = 16 * 1024 * 1024
MAX_FILES = 10000
MAX_PAGES = 3000


def _path(name):
    if (not isinstance(name, str) or len(name) > 1024 or "\\" in name or ":" in name
            or any(ord(c) < 32 for c in name) or any(p in ("", ".", "..") for p in name.split("/"))):
        raise ValueError("Unsafe skill path")
    return name


def load_reference(fetch, skill_id, version_id, path="SKILL.md"):
    """fetch(request) must return the decoded native load_skill result, with a caller-enforced timeout."""
    for value in (skill_id, version_id):
        if not isinstance(value, str) or str(UUID(value)) != value:
            raise ValueError("Pin canonical IDs from search_skills")
    request = {"skill": skill_id, "versionId": version_id, "path": _path(path)}
    offset = file_offset = received = 0
    chunks, names, seen = [], [], set()
    for index in range(MAX_PAGES):
        page = fetch(dict(request, offset=offset, fileOffset=file_offset))
        if (not isinstance(page, dict) or page.get("skillId") != skill_id or page.get("versionId") != version_id
                or page.get("path") != path or page.get("isError") or page.get("error")):
            raise ValueError("Unexpected skill, revision, path or tool error")
        if index == 0:
            size, count, digest = page["byteSize"], page["fileCount"], page["sha256"]
            if (type(size) is not int or not 0 <= size <= MAX_BYTES or type(count) is not int
                    or not 0 <= count <= MAX_FILES):
                raise ValueError("Invalid or excessive inventory")
        elif page["byteSize"] != size or page["fileCount"] != count or page.get("sha256") not in (None, digest):
            raise ValueError("Snapshot metadata changed")
        text, files = page["text"], page["files"]
        if not isinstance(text, str) or not isinstance(files, list) or len(files) > 50:
            raise ValueError("Invalid skill page")
        units = len(text.encode("utf-16-le")) // 2
        received += len(text.encode("utf-8"))
        if units > 6000 or received > size:
            raise ValueError("Unexpected text size")
        chunks.append(text)
        for entry in files:
            name = _path(entry["path"])
            if name in seen:
                raise ValueError("Repeated file")
            seen.add(name)
            names.append(name)
        offset += units
        file_offset += len(files)
        # Hold each exhausted stream at its exact end, never restart it at zero.
        for key, end, delta, remaining in (
            ("nextOffset", offset, units, size - received),
            ("nextFileOffset", file_offset, len(files), count - file_offset),
        ):
            cursor = page[key]
            if remaining == 0 and cursor is None:
                continue
            if remaining <= 0 or not delta or type(cursor) is not int or cursor != end:
                raise ValueError("Missing, repeated or inconsistent cursor")
        if received == size and file_offset == count:
            content = "".join(chunks)
            if hashlib.sha256(content.encode()).hexdigest() != digest:
                raise ValueError("Digest mismatch")
            return content, names
    raise ValueError("Page limit exceeded")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("skill_id")
    parser.add_argument("version_id")
    parser.add_argument("path", help="relative path in the saved skill")
    parser.add_argument("source", type=Path, help="trusted local file for byte comparison")
    args = parser.parse_args()

    def replay(_request):
        line = sys.stdin.buffer.readline(262145)
        if len(line) > 262144:
            raise ValueError("Page too large")
        return json.loads(line)

    try:
        content, names = load_reference(replay, args.skill_id, args.version_id, args.path)
        with args.source.open("rb") as source:
            matches = source.read(MAX_BYTES + 1) == content.encode()
        if not matches or sys.stdin.buffer.read(1):
            raise ValueError("Source mismatch or extra data")
    except (OSError, ValueError, KeyError, TypeError, RecursionError):
        parser.exit(2, "Incomplete or inconsistent pages, source or revision.\n")
    print(json.dumps({"verified": True, "files": len(names), "sha256": hashlib.sha256(content.encode()).hexdigest()}))


if __name__ == "__main__":
    main()
